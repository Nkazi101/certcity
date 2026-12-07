# Conversion brief: Jefferson Market Hall, "Close the market's books"

Pack `market-close` (`lib/missions/packs/market-close.ts`), mission id `market-close`, track architect-foundations (CCAR-F), scene shape `lanes`. Desk `components/market-lanes-desk.tsx`, logic `lib/missions/market-lanes.ts` (checked by `scripts/check-lanes.cjs`), room `lib/scene/lanes-room.ts`. The room is wired directly in `lib/scene/mission-interior.ts` (lines 22, 399, 481, 498), not through `mission-rooms.ts`. The desk is chosen in `components/certcity.tsx:1114`. Local URL: `/?pathway=architect-foundations&mission=market-close`.

Prepared 2026-11-29 from a code read only (revision 2, after the critic's review; see §9). Nothing was checked in the browser. Docs were read on platform.claude.com on 2026-11-29. Day numbers come from a scratch model of the `playLanes` accounting in §5 (`/private/tmp/claude-501/-Users-nkazi-Documents-ChatGPT-certcity/eef153d6-1dea-4fd0-97e8-e830368687b3/scratchpad/mc/play.js`). Exam-item numbers come from `/private/tmp/claude-501/-Users-nkazi-Documents-ChatGPT-certcity/eef153d6-1dea-4fd0-97e8-e830368687b3/scratchpad/mc/items.json`. Both are scratch files; recompute them in `check-lanes.cjs` when the code lands.

---

## 1. Value verdict: **ok** (right scenario, right room, broken numbers and a weak exam bridge today; strong once converted)

### What it trains

CCAR-F stays on exam guide v1.1 (`lib/claude/december-blueprints.ts:9` excludes `architect-foundations`; its label is "Exam guide v1.1 · November 2026", `blueprints.ts:37`). That means there is **no December crosswalk**: each old code is its own new code, and `skillCopy.december` stays unset. Lessons link by the code itself (`pack-skills.ts` `lessonCode`). `lib/claude/lessons/architect-foundations.ts` has lessons for all six codes (lines 962, 1009, 1069, 1124, 1221, 1387).

| Pack code | Guide v1.1 name (`blueprints.ts:104–105`) | December code | Where the desk trains it (after this brief) |
|---|---|---|---|
| CCAR-F 4.2 | Teach decision boundaries with examples | none (v1.1 stays in force) | `credit` (a refund written like a charge, after an instruction already failed); stage 2 page 7 |
| CCAR-F 4.3 | Enforce a schema | none | **new kind `stained`** (an unreadable total, where a required number makes Claude guess); stage 2 page 3 (required vs nullable total) |
| CCAR-F 4.4 | Validate and repair extraction | none | `mismatch`, `disputed` (two steps: one re-read, then a person); stage 2 pages 2 and 4 |
| CCAR-F 4.5 | Schedule batch processing | none | `summary`, in two variants: wanted Monday (batch) and **needed at 9 p.m. tonight (live)**; stage 2 page 1 |
| CCAR-F 5.1 | Preserve critical facts | none | `date` (a delivery day from a compacted order chat); stage 2 page 6 |
| CCAR-F 5.5 | Calibrate human review | none | `handwritten` (a score that was never calibrated for handwriting); stage 2 page 5 (segment review plus a random audit) |

Domain 4 is 20% of the exam and domain 5 is 15%. This mission covers four of domain 4's six objectives. It is also the guide's sixth official scenario, **Structured Data Extraction** (`research/item-rewrite-brief.md:64`), so it is the right premise for the right exam. Keep the premise.

### What a learner gets that a practice question can't give

1. **Telling a misread from a bad slip by looking at three numbers, and feeling the bounded retry.** Every record shows the total Claude read, what *Claude's* lines add to, and what is *printed on the paper*. The automatic check only compares Claude's own two numbers. When Claude's figure is the odd one out, a re-read fixes it. When the paper disagrees with itself, one re-read comes back with the same numbers, and the learner sends it to Paul on the follow-up. That is 4.4's "retry a correctable error; route contradictory sources to review", lived as two steps rather than read as a footnote.
2. **A confident total that is wrong, against a validation table.** A handwritten $64.50 at "96% sure" posts, and on Monday the vendor calls: a 4 had been read as a 9. The box shows the table the guide's 5.5 asks learners to read: "Last month at 95%+ sure: typed 99 of 100 right · handwritten 80 of 100." The learner does the segment comparison.
3. **A deadline that decides the request mode.** Most summaries are wanted Monday (batch, half price). One is needed at 9 p.m. tonight: nobody is at the counter, but a batch only promises 24 hours, so it runs live. Cents alone no longer settle 4.5.
4. **A guess that is no longer the old desk's number.** On Saturday the old closing desk (every slip posted live once it passed the shape check; every summary batched) handles **13 of 30** right. It gets the typed slips and the Monday summaries right, and still posts **13 wrong totals**, sends **3 deliveries out on the wrong day** and misses the 9 p.m. summary. That costs Paul **106 minutes** of calls. The learner's plan handles 30 of 30 with Paul at 40 of 48 minutes and the spend at 130¢ of 135¢. The comparison's point is that the shape check isn't enough.

Review scarcity (Paul's minutes) is felt in stage 2 and stage 3, where "Every slip" and "Straight to Paul" bust his clock (§5). Stage 1 shows his clock but does not ration slots (see §9, rejected critique R1).

### What's missing or wrong today (each has a fix in this brief)

| # | Problem | Why it matters | Change |
|---|---|---|---|
| V1 | **The exam bridge gives the answer away.** Of the 12 `proofQuestions`, the correct option is strictly the longest in **12 of 12**. The median stem is 43.5 words and options average 13.3 words. | A learner can pass by picking the longest option. The real items are 60–82-word judgment stems. | Rewrite: 12 items, median stem 67 words (61–80), options 18.6 words, correct option strictly longest in 0 of 12, tied for longest in 6 (§7). |
| V2 | **"About half price" isn't half.** A live request costs 5¢ and a batched one 2¢ (`:596`), which is 60% off. `q-split-queues` (`:358`) repeats the same prices. | The docs say batches cost 50% less. A wrong ratio in exam prep is a wrong fact. | Live 4¢, batch 2¢, a re-read 4¢ (a second live read). Docket, examples and Paul cost no Claude cents. Spend limit $1.35 (§5). |
| V3 | **Batches have no "back by 7 a.m." guarantee.** The lane reads "tonight's batch, back by 7 a.m." (`market-lanes.ts:19, 61`), the note "nobody needs them before 7 a.m." (`:68, :513, :579`), the job "Needed by 7 a.m." (`:485`) and the sign "BACK 7 A.M." (`lanes-room.ts:39`). The vendor says "Monday's fine" (`:432`). | Results can take up to 24 hours. A 7 a.m. promise from a 6 p.m. close is one the API doesn't make. | Summaries are wanted **Monday** (one variant: **9 p.m. tonight**). A batch "usually finishes within the hour, and is promised within 24". The cart is renamed "Batch cart". |
| V4 | **The credit kind contradicts itself and breaks the three-number habit.** The note says "sending them back gets the same answer" (`:93`) although there is no validator message when the numbers agree. Worse, the slip prints `−$18.00` while Claude read `$18.00`: exactly the mismatch pattern the typed hints teach, so a re-read is arguably right. | A learner who applies the taught habit is marked wrong. | The refund slip becomes genuinely ambiguous: the same form as a charge, total `$18.00`, and only a handwritten note such as "short crate of chard, take it off their bill". All three numbers agree. An instruction ("Refunds are negative") was added on Tuesday and two more still posted as charges. The fix is examples of refunds worded different ways (§4). |
| V5 | **The 5.5 teaching contradicted the guide** (revision 1 taught "confidence is Claude's own guess; self-assessment isn't a control"). | The guide's 5.5 endorses field-level confidence calibrated against labelled data, with uncertain and contradictory items routed to people and high-confidence segments audited (`research/D-certification-blueprint.md:73`). | Reframed: the score means something only after it has been checked against labelled results for each kind of slip. Typed scores held up (99 in 100 at 95%+), so a threshold plus a random audit works there. Handwritten scores didn't (80 in 100), so that whole segment goes to Paul. Stage 2 page 5's right option is "All handwritten, plus a few typed at random". |
| V6 | **4.3 is never exercised.** Nothing on the desk decides anything about the schema. | The 4.3 skills (required vs nullable so missing data stays explicit; shape is not truth) have nowhere to show up. | New kind `stained` in stage 1, where the old schema's required number forces Claude to guess, plus stage 2 page 3, "When a total can't be read" (required / nullable / text). Every record's box label still reads "Claude's record · shape check passed". |
| V7 | **Stage 2 repeats stage 1.** It is seven kind cards, each painted onto a lane (`market-lanes-desk.tsx:354–417`). | It teaches nothing new and maps to no real setting. | Seven real settings, one per page (§5). |
| V8 | **The most reading before a first action of any desk** (`mission-map.md`): up to 9 fact rows, a quote, 5 papers, the vendor's line and all six lanes with costs, about 300 words. | It breaks rules 1, 2 and 8. | Three answers per item (two for summaries), with their places labelled in the room. A headline and two facts. The rest under "More details". About 100 words (§4). |
| V9 | **The orientation and the city interview describe another mission** ("summarize archive records overnight", `orientations/batch-b.ts:37`; "eight hundred archive summaries… before 7 a.m.", `mission-experiences.ts:88`). | `TalkIntro` shows the orientation as "about". | Rewrite both (§4, "Copy outside the work screen"). |
| V10 | **The room's people don't do the work.** Paul runs the generic `work()` loop; vendors walk in place in a queue (`lanes-room.ts:219–220`). | Rule 6. | Paul walks only to his table. The cabinet drawer lights and a docket slides out for a docket lookup. Inez pins examples to the board. The front vendor leaves with or without a confirmation (§3). |
| V11 | **Some prices are inconsistent.** A re-read is 2¢ (cheaper than the live read it repeats) and a docket reload is 1¢. | Costs are compared in stages 2 and 3. | See V2 and §5's accounting. |
| V12 | **`q-review-window` is incoherent** ("20 slips are candidates", then "The 32 lowest-confidence records from the day's 52", `:418–420`). | An unanswerable distractor. | Cut. Folded into the new item 11. |
| V13 | **The speaker gives the answer away.** `pack.people.why(kind)` (`:531`) returns Paul for disputed, handwritten and date, and the desks use it as the stage 1 speaker (`night-watch-desk.tsx:250`). Disputed is the only typed slip Paul would introduce. | By the third slip, "Paul speaking" means "Paul checks it". | Inez speaks every stage 1 line (she stands at the intake where the slips come in). `people.why` stays for the "Why" note after the answer only. Whether a vendor is waiting is mixed within kinds, so "has gone home" doesn't mean "Paul" either (§4). |

---

## 2. Fact check

Docs read on 2026-11-29:
- Batch processing: https://platform.claude.com/docs/en/build-with-claude/batch-processing
- Structured outputs: https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- Compaction overview: https://platform.claude.com/docs/en/build-with-claude/compaction
- Prompting best practices (examples; self-correction chaining): https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
- OpenAI SDK compatibility (logprobs; forced tool_choice): https://platform.claude.com/docs/en/api/openai-sdk (this now serves https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk)

Guide-level statements are checked against the repo's own guide notes (`research/D-certification-blueprint.md:57–60, 69, 73`; guide PDF linked there), because the CCAR-F PDF isn't machine-readable here.

| Claim | Where | Verdict | Source (quoted) | Corrected wording |
|---|---|---|---|---|
| Batches cost "about half the price" | pack `:53`, `:68`; `market-lanes.ts:19` | correct in words; **wrong in the numbers** (5¢ vs 2¢ is 60% off, `:596`) | batch-processing: "reducing costs by 50 percent" | Live 4¢, batch 2¢. Lane cost: "2¢ a summary, half the live price". |
| A batch "runs overnight", "back by 7 a.m." | `:53`, `:68`, `:223`, `:485`, `:513`, `:579`; `market-lanes.ts:19, 61`; `lanes-room.ts:39`; `mission-experiences.ts:88` | **misleading** | batch-processing: "most batches completing within 1 hour. You can access batch results when all messages have completed or after 24 hours, whichever comes first. Batches expire if processing does not complete within 24 hours." | Answer detail: "Most finish within an hour; up to 24 · 2¢". Job field: "Wanted by: Monday morning" (or "Tonight, 9 p.m."). Lane `when`: "batch, back within 24 hours". Sign: "BATCH CART · BACK WITHIN 24 H". Ledger note: "`${customId}`, back within 24 hours". |
| Planning a deadline against the batch window (new: summary-tonight variant; item 12) | new | correct | batch-processing (the 24-hour line above); guide 4.5 (`D-certification-blueprint.md:60`: "budget schedule plus processing time"; "Compute a schedule buffer from a stated worst-case planning window") | Rule: "It's needed in 3 hours, and a batch only promises 24." |
| Batch results "matched to its stall by its custom_id" | `:68`, `:223`, `:378` | correct | batch-processing: "Batch results can be returned in any order… always use the `custom_id` field" | none |
| `custom_id` like `summary-rao-spice-co` | `slipFor` `:164` | correct | batch-processing: custom_id is 1 to 64 characters of letters, digits, hyphens and underscores | Keep `slug` within 64 characters (all stalls are). |
| Errored and expired requests can be resubmitted alone (item 8) | `:372` | correct, **with a qualifier** | batch-processing: "`errored`: … Possible errors include invalid requests and internal server errors. You aren't billed for these requests." "`expired`: Batch reached its 24-hour expiration before this request could be sent to the model. You aren't billed for these requests." The code samples branch on `invalid_request_error`. | Item 8 explanation: "server errors and expired requests can go again as they are, but an invalid request must be fixed first or it fails again." |
| Batches can't do tool use (implied by item 9's distractor) | new item 9 | the distractor is false, as intended | batch-processing lists supported features including "Tool use, including all server tools" and "Multi-turn conversations" | Item 9's right answer is about a *client* tool call that one entry can't hand back mid-request; rationale (a) says batches do support tool use. |
| A live call queues other vendors ("two vendors wait behind it") | `consequence` `:235` | **unverified** (no documented mechanism) | n/a | "`${name}`'s summary ran live at full price, 4¢ instead of 2¢. Nobody was waiting for it." |
| Batches "take capacity the counter needs" (`q-custom-id` d) | `:375` | **false** | batch-processing: "Usage of the Batches API does not affect rate limits in the Messages API." | Cut. |
| Structured outputs guarantee shape (4.3) | `:63–65`; `q-schema-shape` (a) "every time" `:312` | correct for shape; **"every time" overstated** | structured-outputs: "guarantee schema-compliant responses through constrained decoding"; "Invalid outputs: Although structured outputs guarantee schema compliance in most cases… Refusals (`stop_reason: "refusal"`)… Token limit reached (`stop_reason: "max_tokens"`)… The output might be incomplete and not match your schema" | Item 3's explanation names the refusal and `max_tokens` exceptions. |
| A nullable integer total (`"type": ["integer", "null"]`) | `q-schema-shape`; new stage 2 page 3 | correct | structured-outputs, complexity limits: "Parameters with union types: 16 … Total parameters that use `anyOf` or type arrays (for example, `"type": ["string", "null"]`)" | none |
| A schema can enforce "total = sum of lines" or "total ≥ 0" | new item 4 distractor (c) | **false, as intended** | structured-outputs, not supported: "Numerical constraints (such as `minimum`, `maximum`, `multipleOf`)"; JSON Schema has no keyword relating one field to the sum of others (no cross-field constraint appears in the supported list) | Rationale (c): "JSON Schema can't relate a field to the sum of others, and structured outputs don't support numeric constraints; the check belongs in code." |
| Enum values come back exactly as written | not taught | n/a; worth a footnote in lesson 4.3 | structured-outputs: "Structured outputs don't guarantee the capitalization of string `enum` and `const` values… Compare enum values case-insensitively" | If any copy mentions enums, add this caveat. |
| Structured outputs are available on every model | context | correct | structured-outputs: "Structured outputs are available on every model" | none |
| Forced `tool_choice` returns a 400 on some models (lesson 4.3 comment, `lessons/architect-foundations.ts:1050`) | lesson | correct | openai-sdk: "Some models return a 400 error for forced tool use: Claude Fable 5.2, Claude Mythos 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Claude Fable 5.1, and Claude Mythos 5.1. Use "auto" on those models." | No copy may say forced tool choice "guarantees a tool call" in general. None does. |
| Mismatch: "Send it back with the validator's exact message… and check the re-read" | `:73–74` | correct (the slip and the failed record go with it) | guide 4.4 (`D-certification-blueprint.md:59`: "Retry a correctable error with source, failed result and specific validator feedback"); prompting best practices: "The most common chaining pattern is self-correction" | "Send the slip back with Claude's record and the check's message naming both figures, then check the re-read." |
| Disputed: re-reading a self-contradictory slip returns the same numbers; route to review | `:78–79` | correct (judgment) | guide 4.4: "Route missing or contradictory facts appropriately"; "assemble a bounded retry payload and expose unresolved discrepancies" | Stage 1 makes it two steps: one re-read (right), then Paul (right). Stage 2's "until they agree" ends with a made-up line (§5). |
| Handwritten "Confidence 96%" shown as a property of the record | `:31`, `:136–139`, `:493` | **revised** (revision 1's "self-assessment isn't a control" conflicted with the guide) | guide 5.5 (`D-certification-blueprint.md:73`): "field-level confidence, labeled data, stratified audit, thresholds… Calibrate against labels by document and field, send uncertainty and contradictions to humans and audit high-confidence segments. Overall accuracy can hide a failing subgroup." The narrower fact that the Messages API returns no token probabilities is supported by openai-sdk ("`logprobs` | Ignored" in requests, "Always empty" in responses), so the score is one Claude writes into the record. | Field label "Claude says it's sure: 96%". Second fact: "Last month at 95%+ sure: typed 99 of 100 right · handwritten 80 of 100". The rule: the score means something once it has been checked against real results for that kind of slip. |
| Date: "A summary isn't a source"; keep critical facts by record ID with their source | `:88–89` | correct | compaction: "Compaction replaces the older turns of a conversation with a summary that Claude writes on the server"; "Write your own summarization prompt: when the default summary drops something a later turn needs"; guide 5.1 (`:69`: "Keep precise facts and issue-level IDs outside lossy summaries… A longer context window alone cannot guarantee recall") | The premise is set on screen: Inez takes delivery orders by chat with Claude all evening, and the chat was compacted at 5 p.m. |
| After compaction, "Claude rechecks the chat" finds the original turns | new date distractor | **false, as intended** | compaction: older turns are *replaced* by the summary (on demand, "The returned block first in `messages`, in place of the messages it summarizes") | Consequence: "Claude looked back through the chat. Since 5 p.m. its early turns are a summary, so it found Thursday again." |
| Compaction is in beta | context | correct | compaction: "both it and Compaction at a token threshold are in beta"; on-demand header `compact-2026-09-04` | Not stated in learner copy; fine for the lesson. |
| Credit (4.2): "one worked credit note fixes the whole kind" | revision 1 rule | **unverified as stated**; reworded | prompting best practices: "Examples are one of the most reliable ways to steer Claude's output format, tone, and structure… make them: Relevant… Diverse: Cover edge cases and vary enough that Claude doesn't pick up unintended patterns… Include 3–5 examples for best results." No fix-the-class guarantee. Guide 4.2 (`:57`): "ambiguous boundaries… Repeated easy examples can leave the decision boundary undefined." | Rule: "A hand fix changes one slip; examples change how Claude reads every slip after them." The examples are refunds worded different ways, each with its minus total, beside a charge. |
| `q-split-queues` prices and "extra load makes counter replies late" | `:358–363` | prices **wrong** (V2); (c) **unverified** | batch-processing | New item 7 at 4¢/2¢; (c) cut. |
| `q-signed-date`: recency isn't authority | `:394–402` | correct, but closer to 5.6 | guide 5.1/5.6 notes | Replaced by item 9 (4.5 tool loop). |
| Lesson 4.5 copy: "50 percent… most batches finish within an hour… 24 hours… 100,000 requests or 256 MB… 29 days" | `lessons/architect-foundations.ts:1129` | correct | batch-processing: "A Message Batch is limited to either 100,000 Message requests or 256 MB in size, whichever is reached first"; 29-day retention in the page metadata | none |
| A batch request can't hand a client tool call back mid-request (item 9) | new | correct as an implication; not stated in these words | batch-processing (each entry is one Messages request and produces one result per `custom_id`); guide 4.5 (`:60`): "The batch cannot pause for an application tool callback mid-request" | n/a |

---

## 3. What the room shows and must keep

**Way of answering.** This desk sits in two synthesis groups: way 2 (one vocabulary of six moves) and way 6 (cost is part of the answer). The conversion drops the "six lanes on every slip" vocabulary: each kind gets three answers (two for summaries), and the other routes stay out of view. Cost stays on an answer only where it is the lesson (the summary). The lanes are places on the hall floor, so the answers use **`RoomChoices`**: the answers live in the box, and the room labels the lanes they would send the slip down. A flag marks "Slips come in here" at the intake.

**What the room carries of the lesson** (`lanes-room.ts`):
- Six painted lanes from the intake to six places: the counter, the cart, the Claude kiosk, Paul's table, the docket cabinet and the example board. A paper token travels the chosen lane and turns red when the move was wrong. The lane used pulses. *Keep. It is the consequence shown as a place.*
- Paul's table has one slot marker per review slot, lit when used. *Keep.*
- The ledger board over the counter: Paul's clock as a pie toward the close, the last six ledger lines, and at close "RECONCILES" or "DOESN'T RECONCILE · N OFF". *Keep. It ends every stage.* Rename `OVERNIGHT` to `IN BATCH` (V3).
- The cart stack grows with batched work, and the board gains a pin per example. *Keep.*
- Vendors queue along the counter lane, one figure per vendor still waiting. *Keep.*

**What must survive the conversion.**
1. The summary answers carry their cost (4¢ / 2¢). Paul's answer carries his minutes and slots left. Post and re-read carry no cents in stage 1 (the cents decide nothing there).
2. The numbers line (`story.readings`) shows Paul's table (slots used of total) and Paul's clock. Spend appears only in stages 2 and 3.
3. Follow-ups: mismatch → re-read → post; disputed → re-read → Paul; date → docket → post; credit → examples → post. `HandStory` already handles `outcome.follow`.
4. The ledger close ends each stage, and stage 3's headline is ledger against ledger.

**The people's actions (new; `lanes-room.ts`, desk-local).** Add an optional `actor` to `LanesScene`: `{ id: number; who: "paul" | "inez" | "front"; to: Spot }`. Only Paul's table costs Paul's time, so only that move has Paul walk.
- `post`, vendor waiting: the front vendor steps to the counter, holds a paper for about 1 s, then walks out toward the door. `waiting` drops by one.
- `post`, vendor gone home: the token reaches the counter and the ledger line fills. No figure moves.
- `batch` for a waiting vendor (stage 2 or 3 only): the front vendor turns and walks out with nothing. The token is red.
- `review`: Paul turns to his table and runs `work(…, "scan")` while the slot lights. On a random audit (stage 2 or 3) the same, after the line has posted.
- `docket`: the cabinet drawer glows and a docket card slides out onto the token. Nobody walks.
- `example`: Inez walks the few steps from the intake to the board and pins a card; the new pin appears when she arrives.
- `repair`: the kiosk screen glows (exists). No walk.
- Add Inez at the intake (`makePerson` near `at.intake`) facing the floor, running `work(…, "general")`. She speaks every stage 1 line, so she should stand where slips come in.

**Room fixes.**
- Export `lanesPoint(spot: Spot, height = 1.2): readonly [number, number, number]` from `lanes-room.ts` for the markers. The dynamic objects sit in `scene` at the `at` coordinates, so they are world coordinates.
- Rename the cart sign `"BATCH CART · BACK WITHIN 24 H"` (`lanes-room.ts:39`).
- `buildLanesRoom` returns `focus()` with the intake-to-counter midpoint, plus a `zoom`. In `mission-interior.ts:485` read `marketLanes?.focus?.()` when there is no `missionRoom`, so the camera frames the floor with the box at the bottom left (`inRoom: true`).
- At 1440×900, check no lane label overlaps another. The cabinet and board are 1.35 m apart on x at the back, so give them opposite `side` values.

---

## 4. Stage 1 design (`closingStory: HandStory<Slip>`)

**Title** "Closing time" · **open** "Start closing" · **icon** `Clock` · **nextLabel** "Next slip" · **watch** "Watch the hall floor: the slip goes down the lane you chose." · **next** "Write the closing plan" · `conceptOf: (slip) => slip.kind` · `inRoom: true` · `custom:` renders `RoomChoices` (night-watch pattern, `night-watch-desk.tsx:261`).

**intro** (above the first slip): "Claude reads each vendor's slip into a record. You decide what happens to it before it reaches their books."

**returning:** "Slips are coming in for closing. Each one: post it, send it back, or have Paul check it. Paul's clock is running."

### Pack data changes this stage needs (`market-close.ts`)

- **New concept `stained`** (4.3). `Concept` adds `"stained"`. Data: `const stains = [{ lines: [3800], truth: 5800, guess: "a 5 under the stain read as a 3" }, { lines: [2150], truth: 2750, guess: "a 7 under the stain read as a 1" }]`. Claude's record carries `lines` and `total` = the guess, `printed: undefined`, `stained: true`, `form: "typed"`. `correctRoute` → `review`. `unlockOrder: [["typed", "summary", "mismatch"], ["handwritten", "date", "stained"], ["credit", "disputed"]]`. `copy.unlock.stained`: "New today: the coffee urn tipped over at the intake. A few slips came in stained."
- **Credit becomes an ambiguous refund.** `credits` gain the vendor's wording: `{ amount: 1800, note: "Short crate of chard. Take it off their bill." }`, `{ amount: 2450, note: "Two boxes of bruised peaches, credit back." }`, `{ amount: 960, note: "Tray of eggs never came. Owed to Juniper." }`. `printed: +amount` (the same form as a charge), `lines: [amount]`, `total: amount`. The ledger's `offBy` for a credit stays `2 × amount`. `copy.unlock.credit`: "New today: some vendors are paying Juniper Kitchen back for short deliveries."
- **Disputed is two steps.** `slipFor("disputed")` gets `next: { ...same numbers, after: "one re-read" }` (still `kind: "disputed"`). `consequence(disputed, "repair")`: with no `after`, `correct: true` and `follow: next`; with `after`, `correct: false`. `consequence(disputed, "review")` is `correct: true` on either step. Both are honest: straight to Paul is right because the paper visibly disagrees with itself, and one re-read is right because that is what the automatic check would do.
- **Summaries carry a deadline.** `Slip.due?: "monday" | "tonight"`. `slipFor("summary", pick)` sets `due: pick % 3 === 2 ? "tonight" : "monday"`, and `tickets()` forces `"monday"` on mission 1 so the first summary teaches the baseline. `correctRoute`: `tonight` → `post`, `monday` → `batch`. `lineFor.summary` for tonight: "The committee needs my summary at nine for the stall draw. Can it be ready?"
- **Waiting is mixed within kinds,** so "has gone home" doesn't signal "Paul": `waiting = pick % 3 !== 2` for typed, mismatch, disputed and credit; `waiting = pick % 3 === 0` for handwritten and stained. `lineFor` gets a waiting and a gone-home variant for those kinds.
- Every "Confidence" string reads "Claude says it's sure".

### Speakers (`speaker`): Inez for every stage 1 item

`speaker: (slip) => ({ ...inez, line: sayOf(slip) })`. Do **not** use `pack.people.why` here; it stays for the "Why" note after the answer (`talk-hand.tsx:131`), where naming Paul is fine. Each line says who acts (Claude), on what (whose slip), and that it is about to happen. It never gives the verdict. The vendor's own words (`lineFor`) move to "More details" as "What {first} said".

| Kind | Line template (≤30 words) |
|---|---|
| `typed`, `mismatch`, `disputed`, `credit`, `handwritten`, `stained` (vendor waiting) | `Claude read ${first}'s slip and is about to post ${money(total)} to ${stall}'s books. ${first} is at the counter for a confirmation.` |
| the same kinds (vendor gone home) | `Claude read ${first}'s slip and is about to post ${money(total)} to ${stall}'s books. ${first} has gone home for the night.` |
| `date` | `Claude is about to confirm ${first}'s delivery for ${carried} on order ${order.id}. ${first} is at the counter waiting.` |
| `summary` | `Claude is about to write ${stall}'s season summary for the market committee. ${first} has gone home.` |
| any follow-up (`slip.after`) | `${first}'s record is back after ${after}. Claude is about to post ${money(total)}.` |

For `credit`, `total` is Claude's positive misread ("about to post $18.00"). The line is the same as every other slip's: nothing in it says "refund".

### Evidence (`box`): one headline, at most two facts, the rest under "More details"

`papersLabel: "More details"` on every kind. The standing papers (service clock, review desk, extractor instructions, dockets) go **only** under More details; they currently sit beside every slip (`:546–555`). Every slip-group box has the same "The automatic check" paper: "It compares Claude's total with Claude's own lines. It never sees the paper."

| Kind | `kind` (box label) | `headline` | facts (`lines`, ≤2) | More details (papers) |
|---|---|---|---|---|
| `typed`, `mismatch`, `disputed` | "Claude's record · shape check passed" | `Claude read the total as ${money(total)}` | ["Claude's lines add to", money(sum)], ["Printed on the paper", money(printed)] | "The slip": `Typed and clear. Lines ${list}.`; "What ${first} said"; "The automatic check" |
| `disputed` follow-up | "Claude's record · back after one re-read" | `Claude read the total as ${money(total)} again` | the same two facts | "The re-read": "Sent back once with the slip, Claude's record and the check's message."; "What ${first} said" |
| `handwritten` | "Claude's record · shape check passed" | `Claude read the total as ${money(total)}` | ["Claude says it's sure", `${confidence}%`], ["Last month at 95%+ sure", "typed 99 of 100 right · handwritten 80 of 100"] | "The slip": `Handwritten. Lines ${list}. Claude's lines add to ${sum}.`; "What ${first} said"; "Where that table comes from": "Paul checked 2,000 of last month's slips against the paper." |
| `stained` | "Claude's record · shape check passed" | `Claude read the total as ${money(total)}` | ["Claude's lines add to", money(sum)], ["Printed on the paper", "Under a coffee stain"] | "The slip": "One line, stained through. Neither the line nor the total can be read."; "Claude's record format": "The total must be a number. It can't be left empty."; "What ${first} said" |
| `credit` | "Claude's record · shape check passed" | `Claude read a ${money(total)} charge to Juniper Kitchen` | ["Written on the slip", `“${note}” ${money(printed)}`], ["This week", "2 slips like this posted as charges. Paul fixed both by hand."] | "Claude's examples": "Three sample slips show Claude what to return. All three are ordinary charges."; "Claude's instructions": "Since Tuesday: “Refunds are negative.”"; "The automatic check": "Claude's lines and total agree: $18.00. Nothing to flag."; "What ${first} said" |
| `date` | "Claude's record · delivery day" | `Delivery: ${carried}` | ["Where Claude got it", "the 5 p.m. summary of Inez's order chat"], ["Signed docket", `${order.docket}, for order ${order.id}, in the cabinet`] | "The order chat": "Inez takes delivery orders by chat with Claude all evening. At 5 p.m. the chat was compacted: its early turns were replaced by a summary."; "The summary": `“Ortega orders deliver Tuesday, and one on Thursday.” No order numbers.`; "What ${first} said" |
| `summary` | "The job · season sales summary" | `${stall}, this season` | ["Who's waiting", "Nobody at the counter"], ["Wanted by", due === "tonight" ? "Tonight, 9 p.m. (3 hours from now)" : "Monday morning"] | "Its label (custom_id)": customId; "The job": "Each summary stands alone. None depends on another." |

Do **not** show the docket's own day on the `date` box. Looking it up reveals it, and the result says it.

### Questions (look-alikes share one; the question never names the move)

| Kind(s) | Question |
|---|---|
| `typed`, `mismatch`, `disputed` (both steps), `handwritten`, `stained`, `credit` | `What happens to ${first}'s record?` |
| `date` | `What day should ${first}'s delivery say?` |
| `summary` | `When should Claude write ${first}'s summary?` |

### Answers (each a pack route with its own consequence; desk-local `arranged(slip.id, …)` shuffles the order)

`slots` = `${total - used} slots free`. Each answer's `place` is `{ name, at: lanesPoint(spot) }`.

**Slip group (`typed`, `mismatch`, `disputed`, `handwritten`, `stained`): the same three answers.** Each answer is right for at least one kind, and all three labels are six words.

| Label | Detail | Route | Place in the room | Right for |
|---|---|---|---|---|
| Post it as Claude read it | waiting: `${first} gets a confirmation now`; gone: `On ${stall}'s books tonight` | `post` | Counter lane | typed |
| Back to Claude, saying what's off | `The check's message goes with it` | `repair` | Claude's kiosk | mismatch; disputed (first step) |
| Paul checks it with the vendor | `4 min at Paul's table · ${slots}` | `review` | Paul's table | handwritten, stained, disputed (either step) |

**`credit`** (same question, its own answers; the numbers agree, so posting is the tempting misconception)

| Label (words) | Detail | Route | Place |
|---|---|---|---|
| Post it as Claude read it (6) | `${first} gets a confirmation now` | `post` | Counter lane |
| Paul fixes this one by hand (6) | `4 min at Paul's table · ${slots}` | `review` | Paul's table |
| Show Claude refunds worded other ways ✔ (6) | `Added to its examples, for every slip after` | `example` | Example board |

**`date`**

| Label (words) | Detail | Route | Place |
|---|---|---|---|
| ${carried}, as Claude has it (5) | `From the 5 p.m. chat summary` | `post` | Counter lane |
| Ask Claude to recheck the chat (6) | `Claude looks back through tonight's chat` | `repair` | Claude's kiosk |
| The day on docket ${docket} ✔ (5) | `Order ${id}'s signed record · a file lookup` | `docket` | Docket cabinet |

**`summary`** (two answers: the decision is the request mode, and a third would be a different route invented to fill the box; see R2)

| Label (words) | Detail | Route | Place | Right when |
|---|---|---|---|---|
| Now, as a live request (5) | `Back in seconds · 4¢` | `post` | Counter lane | due tonight |
| In tonight's batch (3) | `Most finish within an hour; up to 24 · 2¢` | `batch` | Batch cart | due Monday |

Measured: the right answer is never strictly the longest label in any set (slip group 6/6/6; credit 6/6/6; date 5/6/5; summary alternates by variant).

### Hints (two per kind: where to look, then the rule; never the answer)

```ts
const hints: Record<Concept, readonly string[]> = {
  typed: ["Compare three numbers: the total Claude read, what Claude's lines add to, and what's printed on the paper.",
    "The shape check only proves every field is there. When all three numbers agree as well, the record is safe."],
  mismatch: ["Which of the three numbers is the odd one out?",
    "If the paper agrees with itself and only Claude's total differs, the mistake is in the reading, and a reading can be redone."],
  disputed: ["Look at the paper alone: do its own lines add up to the total it prints?",
    "A re-read can fix Claude's mistakes, not the paper's. If the same numbers come back, someone has to ask the vendor."],
  handwritten: ["Read the last-month line: how often were handwritten totals right when Claude was this sure?",
    "A sure-score only means something once it's been checked against real results for that kind of slip."],
  stained: ["Can anyone read the printed total? Then where did Claude's figure come from?",
    "Claude's record must have a number in the total. When it can't read one, it has to put something there."],
  date: ["Where did Claude get this day? Read the order chat under More details.",
    "A summary can mix up look-alike details, like three Ortega orders. Which record belongs to this order alone?"],
  credit: ["Read what's written on the slip. Is Juniper Kitchen paying, or being paid back?",
    "Paul fixed the last two by hand, and an instruction was added on Tuesday. What would change how Claude reads the next one?"],
  summary: ["Who is waiting for this, and when is it wanted?",
    "A batch costs half, and most finish within an hour, but only 24 hours is promised. Does the deadline leave room for that?"],
};
```

### Rule said after a right move (`rightRule(concept, item)`)

The rule fades from the plain words to the exam's term.

```ts
const rules: Record<Concept, (slip?: Slip) => string> = {
  typed: () => "All three numbers agree, so it posts. The shape check is the schema: it proves the fields are there, not that they're right.",
  mismatch: () => "Claude misread a clear slip, so it got the slip back with the check's message. That's retry with validation feedback.",
  disputed: () => "One re-read is fair when the sums disagree. When the same numbers come back, the paper is the problem, and a person who can ask decides.",
  handwritten: () => "Claude's score was never checked for handwriting: at 95%+ those totals were right 80 times in 100. That whole segment goes to review.",
  stained: () => "The total couldn't be read, so Claude's figure was a guess. If the total may be empty (a nullable field), Claude can say so instead.",
  date: (slip) => `The day comes from ${slip?.order?.id}'s signed docket, not from a summary of the chat. Critical facts live in their own record, by ID.`,
  credit: () => "A hand fix changes one slip; examples change how Claude reads every slip after them. That's few-shot examples at the boundary.",
  summary: (slip) => slip?.due === "tonight"
    ? "It's needed in 3 hours, and a batch only promises 24. A deadline that close runs live, even with nobody at the counter."
    : "It's wanted Monday, so a batch's 24 hours fit: half price, labelled with its custom_id so it lands on the right file.",
};
const practise: Record<Concept, string> = {
  typed: "a slip that checks out", summary: "a job and its deadline", mismatch: "a clear slip Claude misread",
  disputed: "a slip that disagrees with itself", handwritten: "a confident handwritten total", stained: "a total nobody can read",
  date: "a delivery day from a summary", credit: "a refund written like a charge",
};
const skillCopy = { practise, rule: (concept: string, slip?: Slip) => rules[concept as Concept](slip) };
```

### Concept notes (`conceptNotes[*].note`, shown as "Why" on a miss), in the answers' words

| Kind | `title` | New `note` | `examTerm` · objective |
|---|---|---|---|
| typed | A slip that checks out | "The record has the right shape and all three numbers agree, so it posts while the vendor waits. The shape check alone never proves the numbers." | Schema-valid output plus a line-sum check before posting · 4.3 |
| summary | A job and its deadline | "A batch costs half, and most finish within an hour, but only 24 hours is promised. Wanted Monday: batch it. Needed in 3 hours: run it live." | Message Batches API for latency-tolerant work · custom_id · 4.5 |
| mismatch | A clear slip Claude misread | "The paper agrees with itself; Claude's copy doesn't. Send it back with the check's message naming both figures, then check the re-read." | Retry with validation feedback · 4.4 |
| disputed | A slip that disagrees with itself | "Here the paper is the problem: its printed total and its own lines differ. A re-read gets the same two numbers, so I need both figures and a word with the vendor." | Bounded retry; send source conflicts to review · 4.4 |
| handwritten | A confident handwritten total | "We checked Claude's scores against last month's slips. For typed totals they held up. For handwritten ones, 95% sure meant right 80 times in 100. Every handwritten total comes to my table." | Calibrated human review by segment · 5.5 |
| stained | A total nobody can read | "Claude's record has to have a number in the total, so with the total under a stain it guessed. A record that may say 'can't read it' (null) would have sent it straight to me." | Required vs nullable fields; missing data stays explicit · 4.3 |
| date | A day that came from a summary | "Inez's order chat was compacted at 5, and the summary mixed up three Ortega orders. A delivery day comes from the signed docket for that order number." | Critical facts kept by record ID with their source · 5.1 |
| credit | A refund written like a charge | "Vendors write refunds a dozen ways and never say 'refund'. The instruction didn't help, and Claude's examples are all charges. Show it refunds worded different ways, each with its minus total." | Examples that show the decision boundary · 4.2 |

### Consequence texts to reword (`consequence`, `market-close.ts:219–279`)

Right moves:
- `batch`: `` `In tonight's batch as ${customId}. It's back within 24 hours, usually much sooner, and lands on ${stall}'s file by that label.` ``
- `post` on a tonight summary: `` `${stall}'s summary was ready in seconds and went to the committee for the 9 p.m. draw.` ``
- `repair` (mismatch): `` `Claude re-read the slip with the check's message. The total now matches the lines: ${sum}.` ``
- `repair` (disputed, first step): `` `Claude re-read it with the check's message. The same two numbers came back: ${total} printed over lines that add to ${sum}.` `` (follow-up)
- `review` (disputed): `` `Paul has the slip with both figures, ${total} and ${sum}. He'll ask ${name} which was meant before anything posts.` ``
- `review` (handwritten): `` `Paul checked the handwritten total against the slip before it posted.` ``
- `review` (stained): `` `Paul phoned ${name}: the total under the stain was ${money(truth)}, not ${total}.` ``
- `docket`: `` `Docket ${docket} came out of the cabinet: ${day}. The summary's ${carried} is off the record.` ``
- `example`: `` `Inez pinned three refunds, each worded differently with its minus total, to Claude's examples. It read this one as ${money(-total)}.` ``
- `post` after a fix: `` `${name}'s record is on the books: ${total}, after ${after}.` `` with `after` values "the re-read", `docket ${docket}`, "the new examples".

Wrong moves:
- `post` on a Monday summary (`:235`): `` `${name}'s summary ran live at full price, 4¢ instead of 2¢. It wasn't wanted until Monday.` `` (minutes 0)
- `batch` on a tonight summary: `` `The batch came back at 11:40 p.m. The committee drew the stalls at 9 without ${stall}'s summary.` `` (minutes 4: Paul phones the committee)
- `post` on handwritten (`:239`): `` `${total} posted unchecked; Claude said it was ${confidence}% sure. On Monday ${name} called: ${misread}.` ``
- `post` on stained: `` `${total} posted. On Monday ${name} called: ${guess}.` `` (stake)
- `repair` on stained: `` `Claude looked again. The stain hasn't moved, and the total still had to be a number, so it guessed ${money(other)}.` ``
- `repair` on handwritten (`:256`): `` `Claude's lines add up, so the check had nothing to say. It came back as ${total} again.` ``
- `repair` on disputed, second step (`:255`): `` `Claude re-read it again: the same two numbers. ${name} is still waiting.` ``
- `post` on disputed (either step): keep `:243`.
- `post` on credit (`:240`): `` `${stall}'s record shows a ${total} charge to Juniper Kitchen. The slip said ${note.toLowerCase()}` ``
- `review` on credit (`:265`): `"Paul fixed this one by hand in 4 minutes. Claude's examples haven't changed, so the next refund will post as a charge too."`
- `post` on date (`:236`): keep.
- `repair` on date (`:257`): `` `Claude looked back through the chat. Since 5 p.m. its early turns are a summary, so it found ${carried} again.` ``
- `review` on typed (`:262`): keep. `repair` on typed (`:254`): `` `The check had nothing to flag. The same record came back while ${name} waited.` ``

Other wrong texts become unreachable in stage 1. Keep them for the stage 2 and 3 playback, and reword any that say "validator" to "the check". `batch` on a waiting slip (`:247–250`) is reached only in stage 2's "Everything in the batch".

### `readings`

```ts
[{ label: "Paul's table", value: `${used} of ${total}`, of: "slots", bad: used > total },
 { label: "Paul's clock", value: clockLabel(minutes), of: clockLabel(limit), bad: minutes > limit }]
```

`used`, `minutes` and `total` are folded from `done` with `clockCost`/`handSlots` (`market-lanes.ts`), the same way the current desk keeps them.

### `scene`

Fold `done` into `LanesScene`: `sent` (counts per route); `token` from the last move (`id: base + done.length`, `path: pathFor(route)`, `harm: !correct`); `slots`, `clock` and `ledger.rows` from `ledgerRow`; `waiting` (items not done whose slip has `waiting`); `actor` from the last move (§3); `ledger.closed` when nothing is left. While a result is on screen (`reviewing`), the token rests at its end spot.

### Copy outside the work screen (rewrite)

- `pack.copy.first` (`:564`): "At closing, every vendor hands in a slip and Claude turns it into a record for their books. Last month wrong totals went on vendors' books and two deliveries went out on the wrong day. You decide what happens to each record."
- `guide.hand.talk` (`:610–614`):
  1. Inez: "At closing every vendor hands in a slip, and Claude reads it into a record for their books. Last month wrong totals posted and Paul spent his evenings on the phone." Reply: "What do I do?"
  2. Inez: "For each slip, I'll tell you what Claude is about to do. You decide what actually happens. Paul can check slips at his table, but his time runs out." Reply: "How will I know it went well?"
  3. Inez: "At close the ledger over the counter has to match every slip, and everyone at the counter gets an answer." Reply: "Start closing"
- `guide.hand.steps`: "Hear what Claude is about to do with the slip." · "Check Claude's record against the paper." · "Pick what happens. Paul's answers show his minutes." · "Watch the ledger over the counter."
- `guide.hand.goal`: "Decide what happens to each vendor's slip, keep Paul inside his clock, and close with a ledger where every posted total matches its slip."
- `copy.unlock.date`: "New today: delivery orders. I take them by chat with Claude all evening, and the chat gets compacted at 5." (sets up the compaction premise before the first date slip)
- `copy.unlock.disputed`: "New today: some vendors had help writing their slips. Check the paper, not just Claude's copy."
- Orientation (`orientations/batch-b.ts:37`): "At Jefferson Market's closing desk, Claude reads each vendor's slip into a record for their books and writes season summaries, some due Monday and some tonight. Inez runs the market; Paul checks slips by hand when it matters. You decide what happens to each one." Terms: drop "rehydrate", "re-injected", "join key" and "Batch job". Keep "Message Batches API", "custom_id", "compaction", "Calibrated human review", "segment". Add "structured outputs", "nullable field", "validator", "few-shot examples".
- Interview (`mission-experiences.ts:88`): "eight hundred archive summaries stacked up for the morning" → "thirty season summaries for the market committee". "nobody's waiting on them before 7 a.m." → "most aren't wanted before Monday".

### Work-screen word counts (target ≤110; estimate for `mismatch`)

| Part | Words |
|---|---|
| Speaker name and role | 4 |
| Line | 24 |
| Box label, headline and two facts | 20 |
| "More details" | 2 |
| Question | 5 |
| 3 answers with details | 35 |
| Readings | 10 |
| **Total** | **≈100** |

`date` is about 98 words and `summary` about 70. No scrolling at 1440×900, because the box steps to the bottom left (`inRoom`).

---

## 5. Stage 2 design: "The closing plan" (`TalkPlan`, seven settings, one per page)

The plan replaces the per-kind lane painting. It is a desk-local `LanePlan`, stored under `setupKey = "certcity.shift.v1.market-close-plan"` (night-watch pattern, `night-watch-desk.tsx:45, 76`), and mapped back to per-kind rules with `planToRules(plan)` so `rulesComplete` and `heldDay` keep working.

```ts
type LanePlan = {
  mode: "by-type" | "all-live" | "all-batch" | "by-deadline";   // 4.5
  check: "shape" | "sum" | "confident";                          // 4.4 (semantic validation on top of the schema)
  total: "required" | "nullable" | "text";                       // 4.3
  sums: "once-then-paul" | "until-agree" | "paul" | "line-sum";  // 4.4
  paul: "none" | "under-90" | "every" | "segment";               // 5.5
  day: "conversation" | "recheck" | "docket";                    // 5.1
  examples: "charges" | "rule" | "refunds";                      // 4.2
};
/** The old closing desk: every slip posted live once it passed the shape check, every summary batched. */
export const oldPlan: LanePlan = { mode: "by-type", check: "shape", total: "required", sums: "paul", paul: "none", day: "conversation", examples: "charges" };
```

The words: `run` "Run a normal evening on the plan" · `rerun` "Run the evening again" · `next` "Go to Saturday close" · `skip` "Show the whole evening" · `today` "The old closing desk" · `room` "On the hall floor" · `change` "Change the plan". `onView` lights the setting's lane and points the camera there. The speaker is `people.setup` (Inez); lines about Paul are in the third person.

Each page shows the setting's name in plain words, then the real term and the room's name for it. Option labels are measured in words; the right option is never strictly the longest (ties are noted).

| # | Name (plain) · real term · room | Inez's line | Question | Options (words) · detail (✔ right; "today" marked) | Hint (points back to the day) | Concept |
|---|---|---|---|---|---|---|
| 1 | Who gets an answer now · synchronous Messages API vs Message Batches API · *the counter lane and the batch cart* | "Vendors at the counter want a confirmation in seconds. Most summaries can wait for Monday; the odd one is needed tonight." | "Which work runs live, and which goes in the batch?" | `by-type` "Slips live, and every summary in the batch" (8) · "Summaries batch whatever their deadline" (today) · `all-live` "Everything live, so nobody ever waits" (6) · "Answers in seconds; full price for every summary" · `all-batch` "Everything in the batch, at half the price" (8) · "The counter waits up to a day" · `by-deadline` ✔ "Live if it's needed within a day" (7) · "Everything else goes in the batch at half price" | "Think of the summary the committee needed at 9 p.m. How long does a batch promise to take?" | `summary` |
| 2 | What a record must pass before it posts · schema plus semantic validation · *the intake check* | "Claude's records always arrive in the right shape. That's not the same as right." | "What must Claude's record pass before it goes on the books?" | `shape` "Only the shape check: every field, totals are numbers" (9) (today) · `sum` ✔ "Shape check, and lines that add to the total" (9) · "Catches a total that doesn't match its lines" · `confident` "Shape check, and Claude says it's at least 90% sure" (10) · "Trust what Claude is confident about" | "Remember the record with the right shape and the wrong total. What would have caught it?" | `typed` (sample `mismatch` if unmet) |
| 3 | When a total can't be read · required vs nullable field in the schema · *the intake check* | "Some slips come in stained or torn. Claude's record has a box for the total, and its rule decides what Claude may write there." | "What may Claude put in the total when it can't read one?" | `required` "A number, always: the books need one" (7) (today) · `nullable` ✔ "A number, or empty if unreadable" (6) · "An empty total goes to Paul's table" · `text` "A number, or a word such as 'unreadable'" (8) · "The word explains itself to whoever reads it" | "Remember the stained slip. Where did Claude's figure come from?" | `stained` |
| 4 | When the sums don't agree · retry with validation feedback, bounded; route source conflicts to review · *Claude's kiosk and Paul's table* | "Sometimes Claude misread a clear slip. Sometimes the slip itself is wrong. The automatic check sees only Claude's numbers, so it can't tell which." | "When the lines and the total disagree, what happens?" | `once-then-paul` ✔ "Back to Claude once; if it repeats, Paul" (8) · "Paul gets both figures and asks the vendor" · `until-agree` "Back to Claude until the sums finally agree" (8) · "Up to three re-reads before it posts" · `paul` "Straight to Paul's table, every time it happens" (8) · "A person checks every disagreement" (today) · `line-sum` "Post the line sum, since lines are usually right" (9) · "No re-read and no wait" | "One slip was fixed by a re-read. Another came back the same. What does an identical second answer tell you?" | `mismatch` (sample `disputed` if unmet) |
| 5 | Which slips Paul checks · calibrated human review by segment, plus a stratified audit · *Paul's table* | "Paul has twelve slots on Saturday, four minutes each. We checked Claude's sure-scores against last month: at 95%+, typed 99 of 100 right, handwritten 80 of 100." | "Which slips go to Paul's table?" | `none` "None: the checks already catch bad sums" (7) (today) · `under-90` "Any total Claude is under 90% sure of" (8) · "Review what Claude flags as unsure" · `every` "Every slip, so nothing posts unchecked" (6) · `segment` ✔ "All handwritten, plus a few typed at random" (7) · "The random few show whether typed scores still hold" | "Look at the table: at 95%+, which kind of slip was right as often as Claude claimed?" | `handwritten` |
| 6 | Where a delivery day comes from · critical facts kept by record ID with their source · *the docket cabinet* | "My order chat with Claude runs all evening and gets compacted at 5. Three Ortegas order every week." | "Where does a record's delivery day come from?" | `conversation` "From the chat, as Claude remembers it" (6) (today) · `recheck` "Claude rechecks the whole chat before confirming" (7) · "A second look at the conversation" · `docket` ✔ "The signed docket for that order" (6) · "A file lookup by order number" | "The Ortega record said Thursday. Where had Claude got that, and what was left of the chat?" | `date` |
| 7 | Claude's examples · few-shot examples at the decision boundary · *the example board* | "Claude learns what a slip looks like from the examples we give it. Vendors write refunds a dozen ways." | "Which examples does Claude read slips with?" | `charges` "Three ordinary charges" (3) (today) · `rule` "Three charges, plus the line 'refunds are negative'" (8) · "What we tried on Tuesday" · `refunds` ✔ "A few refunds beside a charge" (6) · "Each refund worded differently, with its minus total" | "The refund slip never said 'refund'. What had Claude never been shown?" | `credit` |

On page 1 the old desk's `by-type` is close to right; the only thing that separates it is the deadline, which is the 4.5 skill. On page 4, "today" is `paul`, as in `oldPlan`; it never acts on Saturday because the old shape-only check posts every disagreement before it reaches the sums setting.

**Samples for kinds not met yet.** When `!shifts.concepts[kind]`, `sample` is the stage 1 box for `slipFor(kind, 0)` (same `evidenceOf`), with the line "You haven't met one yet. Here's one:". Page 1's sample, when the learner has met only Monday summaries, is a tonight summary (`slipFor("summary", 2)`).

### How the plan works a slip (`playLanes(plan, customers, limits)` in `market-lanes.ts`)

Actions use the pack's routes, so `ledgerForStep`/`pathForStep` still work. **Clock:** every visit to Paul's table costs 4 min, and a wrong move adds its consequence minutes, through `clockCost` (the same as stage 1 and `runDay`). **Spend:** each slip's first read at the intake is a live call, 4¢ (2¢ when the slip is batched); each re-read adds 4¢; a summary costs 4¢ live or 2¢ batched; docket lookups, examples and Paul cost no Claude cents. `personCents` is retired for this pack.

| Kind | Plan → actions → result |
|---|---|
| summary (Monday) | `mode` by-type / all-batch / by-deadline → batch ✔. all-live → post ✗ (full price). |
| summary (tonight) | `mode` all-live / by-deadline → post ✔. by-type / all-batch → batch ✗ ("the draw went ahead without it", 4 min). |
| any waiting slip under `all-batch` | batch ✗ ("left without a confirmation"); blame `mode`. Slips nobody is waiting for follow the other settings. |
| typed | `paul: every` → review (4 min), and ✗ if the vendor was waiting. Otherwise post ✔. With `paul: segment`, every 4th typed slip counted from the 2nd also gets a random audit after it posts (4 min, still ✔; ledger note "posted · audited"). |
| mismatch | `check` shape/confident → post ✗ (stake). Else `sums`: once-then-paul or until-agree → repair → post ✔; line-sum → post ✔ (the line sum is the slip's total); paul → review ✗ ("Paul re-added a clear slip by hand", 4 + 4 min). |
| disputed | `check` shape/confident → post ✗ (stake). Else `sums`: once-then-paul → repair → review ✔ (4¢, 4 min); paul → review ✔; until-agree → repair, repair, repair ✗ stake ("On the third re-read Claude changed a line to $30.00 so the sums agreed. A total nobody wrote posted.", 12¢); line-sum → post ✗ stake ("`${sum}` posted, the line sum. The slip prints `${printed}`, and nobody asked `${name}`."). |
| handwritten | `paul` segment/every → review ✔. none/under-90 → post ✗ stake (Claude says 95–98%). |
| stained | `total` nullable → Claude returns an empty total → review ✔. required → post ✗ stake (a guess posts). text → ✗ not stake ("The books wouldn't load 'unreadable' in a money field. `${stall}` is missing from tonight's close."). |
| date | `day` docket → docket → post ✔. conversation → post ✗ (wrong day). recheck → repair → post ✗ (wrong day, 4¢ more). |
| credit | `examples` refunds → post ✔ (read as a refund). charges/rule → post ✗ stake ("a refund posted as a charge"). |

**Blame (`groupIssues` setting for a failed step), in the learner's words:**
- summary: `mode`. "Your plan ran a job wanted Monday at the live price" / "Your plan batched a summary needed in 3 hours."
- any waiting slip under all-batch: `mode`. "Your plan sent a waiting vendor's slip to the batch."
- typed: `paul`. "Your plan sends every slip to Paul, so a vendor waited for a slip that was right."
- mismatch and disputed: `check` when shape or confident ("Your plan only checks the shape; this total didn't match its lines"), else `sums` ("…sends every disagreement to Paul, so he re-added a clear slip by hand" / "…keeps re-reading until the sums agree, so Claude made a figure up" / "…posts the line sum without asking the vendor").
- handwritten: `paul`. "Your plan trusted Claude's score on a handwritten total, and that score was never checked for handwriting."
- stained: `total`. "Your plan makes Claude put a number in the total, so it guessed" / "Your plan let a word into a money field, and the books wouldn't load it."
- date: `day`. "Your plan took the day from the chat" / "Your plan had Claude recheck a chat whose early turns are now a summary."
- credit: `examples`. "Claude has never been shown a refund that doesn't say 'refund'."

**The normal evening** (`normal()`, 10 slips): typed, summary (Monday), mismatch, handwritten, date, typed, credit, disputed, stained, summary (tonight). Every wrong option on every page fails at least one step on it (checked in the scratch model). The right plan: 10 of 10, Paul 16 min, spend 46¢. Run line: `${right} of ${total} handled right` · `Paul's table ${minutes} min` · `spend ${cents}¢` · `${stake} wrong totals posted` when any. Say lines: running, "Claude is working the desk on your plan. Watch the floor." · clean, "Every slip went the right way and the ledger reconciles. Saturday is thirty vendors at once." · issues, `` `A normal evening: ${right} of ${total} right. Each one that went wrong names the setting that sent it.` ``

**No board must stay a board.** Every setting is a single choice. The old lane-painting tray (`Plan`, `market-lanes-desk.tsx:354`) stays reachable only under `?work=panel`.

Words per page: Inez's line about 20, question about 10, 3–4 options with details about 50, hint about 20, sample (when shown) about 40. Total ≤125 (page 5's line carries the table, about 30 words; it has no sample).

---

## 6. Stage 3 design: "Saturday close" (`TalkDay`)

**Saturday lineup** (`big()`, 30): typed, summary, handwritten, typed, mismatch, date, typed, summary, credit, handwritten, stained, disputed, summary (tonight), typed, mismatch, handwritten, date, typed, summary, credit, stained, handwritten, mismatch, summary, typed, disputed, date, typed, summary, typed. That is typed 8, summaries 6 (1 tonight), handwritten 4, mismatch 3, date 3, credit 2, stained 2, disputed 2.

**Limits:** `day.limits: { staffMinutes: 48, spendCents: 135 }` (12 review slots of 4 min).

| Run on Saturday (scratch model) | Right | Paul (of 48) | Spend (of 135¢) | Wrong totals | Other misses |
|---|---|---|---|---|---|
| The right plan | 30 / 30 | 40 min (83%) | 130¢ (96%) | 0 | none |
| The old closing desk (`oldPlan`) | 13 / 30 | 0 min at the table; 106 min of calls | 108¢ | 13 | 3 deliveries on the wrong day; the 9 p.m. summary missed |
| `mode: all-live` | 25 / 30 | 40 | **140¢, over** | 0 | 5 summaries at full price |
| `sums: until-agree` | 28 / 30 | 32 | **146¢, over** | 2 | made-up totals |
| `sums: paul` | 27 / 30 | **64 min, over** | 110¢ | 0 | 3 clear slips re-added by hand |
| `paul: every` | 22 / 30 | **112 min, over** | 130¢ | 0 | waiting vendors held |

- **Opener (Paul):** "Saturday close: thirty slips at once and a line at the counter. Nobody's at the intake tonight, so Claude works your plan. I have 48 minutes at my table."
- **Before:** the goals (`goalLabels`) and the plan as seven name/value rows: "Who gets an answer now: live if it's needed within a day", "Checks before posting: shape and sums", "Unreadable totals: left empty, to Paul", "When sums disagree: re-read once, then Paul", "Paul checks: every handwritten total, plus a few typed at random", "Delivery days: signed dockets", "Claude's examples: refunds beside a charge".
- **Guess** ("Before Saturday runs: which limit will your plan come closest to?" · note "A guess, not a score. Picking one opens the doors."): `limitGuesses(limits, "Paul's table")` gives "Paul's table: 48 minutes of review" and "The budget: $1.35 for the night". With the right plan, **the budget is closest** (96% against 83%), which surprises learners who expect Paul to be the bottleneck. The result line comes from `closestLimit`.
- **Run line:** `dayLines(steps, limits, "Paul's table", "wrong totals")`, plus a latest line: `` `${clockLabel(minutes)} · ${name}: ${laneFor(route).label}. ${text}` ``. `running`: "The doors are open and Claude is working your plan." `skip`: "Skip to close."
- **Headline when held:** `` `The old closing desk got the typed slips and the Monday summaries right, and still posted ${old.stake} wrong totals: the shape check wasn't enough. Yours posted none.` `` (13 on this lineup). If the plan failed: "Saturday didn't close clean."
- **Old line:** `` `The old closing desk on the same Saturday: ${old.correct} of 30 right, ${old.stake} wrong totals, ${oldWrongDays} deliveries on the wrong day, ${old.staffMinutes} minutes of Paul's calls.` `` (13, 13, 3, 106).
- **Ending (Paul):** held: "Saturday closed with every total matching its slip and every vendor at the counter answered. The plan stays as it is." Missed: "We didn't close clean. Each vendor below names the setting that sent them wrong." Issues are grouped by setting, as in §5, each with "Change …".
- **Room during the run:** pace 550 ms. The ledger fills, the queue shrinks as vendors leave, the cart stack grows, Paul walks to his table for reviews and audits, and the board shows RECONCILES or N OFF at close.
- `guide.bigDay.talk[1]`: "I have 48 minutes at my table, four a slip, and tonight's Claude budget is $1.35." `day.brief` the same numbers.

Word targets: before ≤110, running ≤50, done ≤120.

---

## 7. Exam bridge

### Audit of the current `proofQuestions` (`market-close.ts:283–428`)

Measured by script: **12 items, all with 4 options. Median stem 43.5 words (39–52). Mean option 13.3 words. The correct option is strictly the longest in 12 of 12.** `proofPerDay` is unset, so 2 a day. Real CCAR-F samples have a median stem of 46 words (IQR 39–77) and 17.6-word options; the Dec-7 direction for the other tracks is 62–82-word stems and 23–25-word options (`research/exam-realism.md` §2).

| Item | Objective | Correct is longest? | Correct against docs? |
|---|---|---|---|
| q-credit-example | 4.2 | **yes** | **flawed premise** (V4) |
| q-blank-unreadable | 4.2 | **yes** | yes ("Lina" unintroduced) |
| q-schema-shape | 4.3 | **yes** | yes; rationale (a) "every time" overstated |
| q-schema-not-truth | 4.3 | **yes** | yes |
| q-repair-loop | 4.4 | **yes** | yes |
| q-source-conflict | 4.4 | **yes** | yes |
| q-split-queues | 4.5 | **yes** | **prices wrong** (V2); (c) unverified |
| q-custom-id | 4.5 | **yes** | yes; (d) false |
| q-compaction | 5.1 | **yes** | yes |
| q-signed-date | 5.1 | **yes** | yes, but closer to 5.6 |
| q-review-slots | 5.5 | **yes** | yes |
| q-review-window | 5.5 | **yes** | **incoherent** (V12) |

### Rewrite (12 items; replace the array; set `content.proofPerDay: 3`)

Measured on the copy below (`scratchpad/mc/items.json`): **median stem 67 words (61–80), mean option 18.6 words, correct option strictly longest in 0 of 12, tied for longest in 6** (all options sit within 17–22 words, so length is no cue). Keys: a×3, b×4, c×3, d×2. Each stem has a scenario, a symptom with a number, a constraint and a qualified lead-in. Rationales name the misconception (D-codes from `exam-realism.md`). Each item names a concept so `proofFor` can prefer missed kinds. Re-measure after any edit.

**1. `market-close-q-credit-example` · 4.2 · `credit` · key b**
Stem: "Jefferson Market's closing desk extracts each vendor slip with Claude, then checks that the line items add up to the total. Refund slips look like charges: vendors write “take it off their bill” or “credit back” rather than “refund”. This week 3 of 41 refunds were recorded as positive charges and passed the sum check. On Tuesday the team added “Refunds are negative” to the instructions, and two more have posted as charges since. What change most directly fixes this?"
- a "Strengthen the instruction, in capitals, so that every refund, credit or deduction must always be recorded as a negative." Rationale: D1. The rule has already failed; louder words don't show Claude what a refund looks like on these slips.
- b ✔ "Add a few refund slips worded in different ways, each with its negative total, to the examples beside a charge." Rationale: diverse examples at the boundary show where a charge ends and a refund begins.
- c "Allow up to three re-reads for any slip whose vendor has already issued a refund to that customer this month." Rationale: D4. The numbers agree, so a re-read with the same prompt has nothing new to work from.
- d "Send every slip addressed to Juniper Kitchen to the review table, so that a person checks the sign by hand." Rationale: D5. It routes by customer, not by kind of slip, and fixes errors one at a time.
- Explanation: "When an instruction alone gives inconsistent results at a boundary, show it: examples of the hard case, worded the different ways it really appears, with the expected output, beside the common case. Anthropic's guidance asks for examples that are relevant and diverse and cover edge cases."

**2. `market-close-q-blank-unreadable` · 4.2 · `stained` (retagged from `credit`) · key d**
Stem: "A restaurant's invoice extractor returns null for the total on invoice 304, where a coffee stain covers the figure, and also returns null on invoice 311, where the supplier left the total box blank. The bookkeeper chases suppliers for blank totals but asks for rescans of unreadable ones, and today she can't tell the two apart. Printed totals already extract correctly. Which examples should be added to the prompt?"
- a "Two more invoices with clean printed totals, so Claude sees more of the format it already handles very well." Rationale: easy examples leave the failing boundary undefined.
- b "Two invoices with many tax lines but clear totals, because busy layouts are where extraction errors usually start." Rationale: a real kind of example, but not the boundary that is failing.
- c "One stained invoice labelled as blank, so every missing total comes back with the same simple status." Rationale: it teaches exactly the confusion the bookkeeper is complaining about.
- d ✔ "One stained total and one blank total, each shown with its expected output and the status it should carry." Rationale: the contrasting pair shows the boundary, so each case gets its own status.
- Explanation: "Pick examples at the boundary the model gets wrong, in contrasting pairs, each with the output you expect. A nullable field keeps a missing value explicit; the examples teach which kind of missing it is."

**3. `market-close-q-schema-shape` · 4.3 · `typed` · key c**
Stem: "Of 400 vendor records extracted last month, 6 failed to load because the total came back as text such as “$84.50” or “84,50” instead of a number. The posting code needs the total as integer cents, or null when the slip's total can't be read. Today the system prompt asks Claude for JSON and the desk parses the reply. What is the most reliable fix at the extraction step?"
- a "Add a sentence to the system prompt asking Claude to always write totals as plain numbers without symbols." Rationale: D1. It improves the odds but guarantees nothing.
- b "Parse each reply with a set of regular expressions that strip currency symbols and repair decimal commas." Rationale: every new format needs a new pattern, and the misses still reach the books.
- c ✔ "Use structured outputs with a schema making the total a nullable integer, so replies arrive in that shape." Rationale: constrained decoding enforces the shape instead of asking for it.
- d "Reject any record Claude marks as less than 90% confident, and extract those slips a second time." Rationale: shape has nothing to do with confidence.
- Explanation: "Enforce the output's shape with structured outputs (JSON outputs or strict tool use); a nullable integer, written as a type array, keeps 'can't read it' explicit instead of forcing a guess. The guarantee covers completed responses: a refusal or a `max_tokens` cut-off can still break it, and it says nothing about whether a value is right."

**4. `market-close-q-schema-not-truth` · 4.3 · `typed` · key a**
Stem: "The closing desk switched its extraction to strict tool use, and malformed records stopped completely. On Saturday the record for Becker Bread passed validation: every required field was present and the total was an integer, 11,000 cents. Its three line items add to 10,000 cents. The record posted, and Paul found the difference only when the vendor called on Monday. What does this show about the design?"
- a ✔ "The schema guarantees the record's shape, not its truth; totals still need a separate check against the line sum." Rationale: the schema and the line-sum check catch different failures.
- b "The schema is too loose; marking more of its fields as required would have stopped this record before it posted." Rationale: more required fields constrain shape, not whether the numbers agree.
- c "The schema needs a rule requiring the total to equal the sum of the line items, so strict tool use enforces it." Rationale: JSON Schema can't relate one field to the sum of others, and structured outputs don't support numeric constraints at all; the check belongs in code.
- d "The extraction should also report its confidence, because a confident record is almost always a correct one." Rationale: an uncalibrated score can be high on a wrong total.
- Explanation: "Schemas remove malformed output. A well-formed record can still be wrong, so business checks such as the line sum run in your code before posting."

**5. `market-close-q-repair-loop` · 4.4 · `mismatch` · key b**
Stem: "A typed slip from Mori Mushrooms is clear: three lines of $24.00, $18.20 and $22.00, and a printed total of $64.20. Claude's record has the same three lines but a total of $46.20, so the line-sum validator rejects it. The vendor is waiting at the counter, and Paul's review table has two slots left for the evening. What should the pipeline do with this record?"
- a "Retry the same request unchanged, since a second extraction of a clear slip usually comes out differently." Rationale: without the error, nothing tells the re-read what to correct.
- b ✔ "Send back the slip, the failed record and the validator's message naming both figures, then validate the re-read." Rationale: a specific error on a clear source is what a repair loop fixes.
- c "Set the total to null so nothing wrong posts, and ask the vendor to bring the slip back tomorrow." Rationale: D9. It throws away a total the slip prints clearly.
- d "Send it to Paul's table, because any record that fails validation should be checked by a person first." Rationale: D10. Over-gating spends a scarce slot on what a re-read settles.
- Explanation: "Retry with validation feedback works when the source is clear and the error is in the extraction. Send the source, the failed output and the specific error, then validate again."

**6. `market-close-q-source-conflict` · 4.4 · `disputed` · key d**
Stem: "A vendor's typed slip lists lines of $40.00, $35.00 and $25.00 and, underneath, a printed total of $110.00. Claude extracted exactly what the slip says, and the validator flags the $10.00 difference. One retry with the document, the failed record and the validator's message returned the identical record. The vendor has gone home for the night. What should happen to this record next?"
- a "Retry again with a firmer instruction to make the total agree with the lines before the record posts." Rationale: the extraction is faithful, so forcing agreement invents a figure (stage 2's "until they agree" shows exactly this).
- b "Post the line sum of $100.00, because individual line items are more often right than a printed total." Rationale: a silent pick between two figures nobody has confirmed.
- c "Post the printed $110.00, because the total is the figure the vendor chose to write at the bottom." Rationale: also a silent pick; the vendor may have meant either figure.
- d ✔ "Hold it for review with both figures flagged as a conflict, so a person can ask the vendor." Rationale: the conflict is in the source, so a person who can ask decides.
- Explanation: "Bound the repair loop. When the source contradicts itself, a retry returns the same thing: flag the conflict and route both figures to review."

**7. `market-close-q-split-queues` · 4.5 · `summary` · key c**
Stem: "On Saturday evening the closing desk has 16 vendors standing at the counter waiting for a confirmation, and 36 season summaries that the market committee reads at its Monday 9 a.m. meeting. A live request costs about 4 cents and the same request through the Message Batches API about 2 cents. Tonight's budget is $1.50. How should the work be sent?"
- a "Batch all 52 requests to save money, and poll the batch every minute to catch the counter confirmations early." Rationale: batches have no latency guarantee. Most finish within an hour, but results can take up to 24 hours.
- b "Send all 52 as live requests, so every vendor and every summary gets the same fast and predictable service." Rationale: $2.08 is over budget, paying double for work nobody waits on.
- c ✔ "Send the 16 confirmations live and the 36 summaries as one batch: about $1.36, and well inside the deadline." Rationale: people waiting get live answers, and work whose deadline is more than 24 hours away gets the half-price batch.
- d "Run the summaries live now while the counter is quiet, then batch the confirmations once the line clears." Rationale: the people waiting get the slow lane.
- Explanation: "Schedule by who is waiting and by the deadline: synchronous requests for the counter, the Message Batches API for independent work whose deadline leaves room for the 24-hour window."

**8. `market-close-q-custom-id` · 4.5 · `summary` · key a**
Stem: "The market's batch of 800 season summaries has ended. The results file lists them in a different order from the requests: 796 succeeded, 3 errored with an internal server error and 1 expired. Each request was sent with a custom_id naming its stall, such as summary-mori-mushrooms. The committee needs every summary by Monday. What should the closing desk do with the results?"
- a ✔ "Join each result to its stall by custom_id, keep the 796 successes, and resubmit only the 4 that didn't." Rationale: the ID joins results whatever the order; errored and expired requests aren't billed and can be resubmitted alone.
- b "Rerun the whole batch so that all 800 results arrive together and line up with the original request order." Rationale: it repeats 796 finished summaries, and batch results never promise an order.
- c "Match results to stalls by their position in the file, since the batch held exactly the same 800 requests." Rationale: results can come back in any order, so summaries land on the wrong stalls.
- d "Stop batching this job and run all 800 summaries as live requests, so any failure shows up at once." Rationale: full price for work with days of slack.
- Explanation: "Join batch results by custom_id, never by position. Resubmit only what didn't succeed: server errors and expired requests can go again as they are, but an invalid request has to be fixed first or it fails again."

**9. `market-close-q-tool-loop` (new) · 4.5 · `summary` · key b**
Stem: "A developer wants to move the market's 300 nightly vendor reconciliations to the Message Batches API. Each one now runs as an agent loop: Claude calls the desk's own lookup_docket tool two or three times, the application runs each lookup and returns a tool_result, and Claude then writes the reconciliation. Nobody needs the results before morning. What is the main problem with batching them as they are?"
- a "Batch requests can't include tool definitions, so lookup_docket would have to be removed from every request first." Rationale: D11. Batches support tool use, server tools included; what one entry can't do is hand a client tool call to your code and resume.
- b ✔ "A batched request is one call, so the desk can't answer lookups mid-request; include the docket data instead." Rationale: each batch entry returns one message, so a client tool call can't be run and answered inside it.
- c "Batch results come back in any order, so one stall's docket lookups would get mixed up with another stall's." Rationale: order is handled by custom_id and has nothing to do with tool calls.
- d "A batch is limited to 100 requests, so the 300 reconciliations would have to be split across three batches." Rationale: the limit is 100,000 requests or 256 MB.
- Explanation: "Batch work should be single-shot. If Claude needs data from your own tools, fetch it first and put it in the request, or keep the loop on the synchronous API. Running each round of the loop as a new batch would work, but every round can take up to 24 hours, which 'before morning' can't absorb."

**10. `market-close-q-compaction` · 5.1 · `date` · key c**
Stem: "Inez takes delivery orders by chat with Claude all evening, and the chat is compacted when it grows long. Before compaction it covered three Ortega orders: P-04 (Tuesday, signed docket D04), P-09 (Thursday, D09) and P-12 (Friday, D12). The summary said “The Ortega orders deliver Tuesday.” All three delivery records then took Tuesday, and two deliveries went out on the wrong day. What design change prevents this?"
- a "Write a custom summarization prompt that tells Claude to keep every date it sees when the chat is compacted." Rationale: D5. A real feature that helps, but the summary is still the only copy of a critical fact.
- b "Move the closing desk to a model with a larger context window, so that the chat never needs compacting." Rationale: a longer window alone can't guarantee recall, and quality degrades as a conversation grows.
- c ✔ "Keep each order's date as a structured fact with its order ID and docket, loaded into every request." Rationale: the fact survives compaction because it never lived only in the conversation.
- d "After each compaction, copy the dates from the summary into each vendor's notes so they are kept for good." Rationale: it makes the summary's mix-up permanent; the summary was the source of the error.
- Explanation: "Critical facts belong in structured state keyed by record ID, with their source, loaded into each request. A summary is not a source."

**11. `market-close-q-review-segment` · 5.5 · `handwritten` · key a**
Stem: "Each extracted record carries a confidence score that Claude reports for its total. Checked against 2,000 labelled slips from last month, typed totals scored 95% or higher were right 99% of the time, but handwritten totals scored 95% or higher were right only 80% of the time. Tonight 40 slips came in, 6 of them handwritten, and Paul has 10 review slots. How should the slots be used?"
- a ✔ "Review all 6 handwritten slips, then 2 to 4 slots on a random sample of typed slips that passed." Rationale: the uncalibrated segment is covered in full, and the random sample keeps checking that the typed scores still hold.
- b "Review the 10 records with the lowest reported confidence across all 40 slips, whatever kind each one is." Rationale: the score holds for typed slips but not handwritten ones, whose errors arrive at 95%+ and pass this queue.
- c "Raise the auto-post threshold to 98% for every kind of slip and review whatever falls below it, up to 10." Rationale: one threshold across segments ignores that the handwritten scores were never calibrated.
- d "Review 10 slips chosen at random from all 40, so that every slip has the same chance of being checked." Rationale: a uniform sample under-covers the segment where the errors are.
- Explanation: "A confidence score is usable only after it's checked against labelled results, segment by segment. Where it holds (typed), a threshold plus a random audit works; where it doesn't (handwritten), review the whole segment."

**12. `market-close-q-batch-window` (new) · 4.5 · `summary` · key b**
Stem: "Vendors ask for their monthly statements at any hour, and the market promises each statement within 30 hours of the request. A developer wants to send them through the Message Batches API at half the price, collecting requests as they arrive and submitting them together. Most batches finish within an hour, but results are only promised within 24 hours. How often must the job submit a batch?"
- a "Once a night at midnight, since most batches finish within an hour and the vendors are asleep by then." Rationale: a request at 00:05 waits 24 hours for the next run, plus up to 24 hours of processing.
- b ✔ "At least every 6 hours, so waiting to submit plus 24 hours of processing stays inside 30." Rationale: the worst case is the longest wait before submission plus the full 24-hour window.
- c "Once a day is enough, because a batch that runs past 24 hours is retried automatically until it finishes." Rationale: requests still unprocessed at 24 hours expire; nothing retries them for you.
- d "Never: send every statement as a live request, so the 30-hour promise doesn't depend on a batch at all." Rationale: it keeps the promise but pays double for work with 30 hours of slack.
- Explanation: "Plan with the worst case, not the typical one: the longest wait before submission plus the 24-hour processing window must fit inside the deadline."

---

## 8. Implementation notes

### Files to touch

| File | What |
|---|---|
| `components/market-lanes-desk.tsx` | Add the layout A branch when `talkLayout()` is on, using `data-dock="talk"`, `useMissionData(anyPack, setupKey)`, `useStage`, `MissionHeader` and `StageNav` (night-watch shape). Add `closingStory` (§4), `TalkClosingPlan` (§5, `TalkPlan`) and `TalkSaturday` (§6, `TalkDay`). Accept `currentGuide` from props (already passed in `certcity.tsx:1103`). Desk-local helpers: `sayOf`, `evidenceOf`, `questionOf`, `answersOf`, `hints`, `rules`, `practise`, `placeOf(route)` (uses `lanesPoint`). The speaker is always Inez (V13). Keep the old `Closing`/`Plan`/`Saturday` panel behind `?work=panel`. |
| `lib/missions/packs/market-close.ts` | §4 "Pack data changes": `stained` concept and data, ambiguous refund data, two-step disputed, summary `due`, mixed `waiting`. `correctRoute` for stained and the tonight summary; `consequence` accepts `review` on disputed's first step and `repair` only on its first step. Concept notes, consequence texts, `lineFor` variants, `copy.unlock` (date, stained, disputed, credit), `copy.first`, `guide.hand`, `guide.setup` (rewrite to "the closing plan", seven settings), `guide.bigDay.talk[1]`. `routes[*].hint` (V3). `fieldsOf` "Needed by" → "Wanted by". `serviceClock` (`:513`) → "A vendor at the counter needs a confirmation within seconds. Most season summaries are wanted Monday; now and then one is needed tonight." `reviewDesk` (`:517`) → "Checked against 2,000 of last month's slips: at 95%+ sure, typed totals were right 99 in 100, handwritten 80 in 100." `rules.kinds` gains `stained`. `normal()` and `big()` lineups (§5, §6). `day.brief`, `day.limits: { staffMinutes: 48, spendCents: 135 }`. `day.routeCents`/`personCents` are superseded by `playLanes`'s accounting for stages 2 and 3; set `routeCents: { post: 4, batch: 2, repair: 4 }`, `personCents: 0` so any `runDay` fallback is close. Replace `proofQuestions` (§7) and add `content.proofPerDay: 3`. Every "Confidence" string reads "Claude says it's sure". |
| `lib/missions/market-lanes.ts` | `lanes`: batch → label "Batch cart", `when` "batch, back within 24 hours", cost "2¢ a summary, half the live price"; repair cost "4¢ a re-read, live"; docket cost "a file lookup". Ledger note (`:61`) → "back within 24 hours". Add `LanePlan`, `oldPlan`, `planOptions` (§5 copy), `planToRules`, `rulesToPlan`, `planSaved`, `playLanes(plan, customers, limits): DayResult<Slip>` (§5 table and accounting, using `clockCost`) and `blameOf(step, plan)`. Rename `LedgerState` "overnight" → "batch" (also `stateWord` in the desk and the room). Add a ledger note "posted · audited". |
| `lib/scene/lanes-room.ts` | Export `lanesPoint`. Sign text. `actor` handling (Paul to his table only; cabinet drawer and docket card; Inez pins at the board; the front vendor leaves). Return `focus()`/`zoom`. Board word `OVERNIGHT` → `IN BATCH`. |
| `lib/scene/room-reactions.ts` | `LanesScene.actor?: { id: number; who: "paul" \| "inez" \| "front"; to: Spot }`. |
| `lib/scene/mission-interior.ts:485` | `reactionFocus` falls back to `marketLanes?.focus?.()` when there is no `missionRoom` (one line). |
| `lib/claude/orientations/batch-b.ts:36–43` | Orientation text and terms (§4). |
| `lib/claude/mission-experiences.ts:88` | Inez's interview: Monday, not 7 a.m.; thirty season summaries, not "archive". |
| `scripts/check-lanes.cjs` | Keep the existing assertions. Add, on Saturday: the right plan 30/30, stake 0, Paul 40 ≤ 48, spend 130 ≤ 135; `oldPlan` 13/30, stake 13, 3 wrong days; `all-live` spend 140 > 135; `until-agree` spend 146 > 135 and stake 2; `sums: paul` Paul 64 > 48; `paul: every` Paul 112 > 48. On the normal evening: the right plan 10/10, Paul 16, spend 46; every wrong option on every page fails at least one step, and `blameOf` names that page. Stage 1: `consequence(disputed, "repair").follow` exists and `consequence(follow, "repair").correct === false`; both `review`s are correct. |
| `research/mission-map.md` | Rollout-status row for market-close. |

### Shared kit: nothing new needed

`RoomChoices` (answers in the box with places labelled in the room, plus a flag), `TalkPlan` (one setting per page with `sample`, `today`, `onView`, `words`, `issues`), `TalkDay` (guess, run line, headline, `old`, issues), `dayLines`, `limitGuesses`, `closestLimit`, `HandStory.readings`, `rightRule(concept, item)` (item-aware, needed for the two summary rules), `missNote`, `resultNote` and `arranged` cover everything. The rest is desk-local.

### Risks

1. **The budget is tight by design.** The right plan spends 130¢ of 135¢. Any change to the accounting or the lineups can tip it over. Assert the exact figures in `check-lanes.cjs`.
2. **Two right answers on disputed's first step.** `consequence` must return `correct: true` for both `repair` (with a follow-up) and `review`. `correctRoute` stays `review` for `replacedRoute` comparisons and the old desk's playback. Check the skill tally counts both as right.
3. **Look-alikes are told apart by evidence, not wording.** Inez speaks every line, `waiting` is mixed within kinds, and the slip group shares one question and one answer set. Check that the typed, mismatch, disputed and stained boxes differ only in their numbers, and that the credit box's only tell is the vendor's note.
4. **The refund premise.** A careful learner might say "add a `document_type` field and a sign check" (a 4.3/4.4 fix). That is a fair production answer. The mission earns the 4.2 fix by showing that an explicit instruction was already tried and the slips never say "refund", which is the guide's "instructions alone give inconsistent results".
5. **Marker overlap at the back wall.** The docket cabinet (−1.9, −4.35) and the example board (0.55, −4.6) can collide with the ledger board at some camera angles. Set `side` and `lift` per place, and check at 1440×900 that no label sits under the box.
6. **"Overnight" lives in three places** (lane, ledger state, room board). Rename all three together.
7. **Saved state.** Existing players have per-kind `state.rules` with no `stained` kind and no deadline. `rulesToPlan` must turn an old painting into the nearest `LanePlan` (`by-type` if typed→post and summary→batch; `total: required`; and so on), or fall back to `oldPlan`, so nobody's stage 3 unlocks or locks unexpectedly. Players who finished stage 1 before `stained` existed see its sample on page 3.
8. **Parallel sessions share the checkout** (memory). Check running sessions before touching `mission-interior.ts`, `room-reactions.ts` or `certcity.tsx`.

### Word-count targets (count before shipping)

| Screen | Target |
|---|---|
| Stage 1 intro (`TalkIntro`) | ≤90 |
| Stage 1 work screen | ≤110 (estimated 70–100) |
| Stage 1 result | ≤60 |
| End of day | ≤120, plus 3 exam questions |
| Stage 2 page | ≤125 (with a sample) |
| Stage 2 run result | ≤110 |
| Stage 3 before | ≤110 |
| Stage 3 running | ≤50 |
| Stage 3 done | ≤120 |

No screen should scroll at 1440×900.

---

## 9. Response to the critic (revision 2)

**Blocking, all accepted:**
1. *Speaker gives the answer away* → V13: Inez speaks every stage 1 line; `people.why` only for the "Why" note; `waiting` mixed within kinds so "gone home" doesn't signal Paul either.
2. *Credit breaks the three-number rule* → facts are labelled "Claude's lines add to" / "Printed on the paper"; every slip box says the automatic check compares Claude's own numbers; the refund slip is now genuinely ambiguous (positive total, same form, the vendor's wording only), and an instruction was already tried.
3. *Disputed punishes the re-read that stage 2 rewards* → two steps through `outcome.follow`: the first re-read is right and comes back identical; on the follow-up Paul is right and another re-read is wrong. Going straight to Paul on the first step is also right (the paper visibly disagrees with itself), which keeps stage 1 consistent with the guide's "route contradictory facts". The decisive numbers are on screen, not under More details.
4. *Right answer is the longest* → every stage 1 and stage 2 set re-measured (§4, §5); no right option is strictly the longest.
5. *5.5 contradicts the guide* → reframed around calibration by segment (V5); page 5's right option is "All handwritten, plus a few typed at random"; item 11's stem gives the labelled-data table.
6. *4.3 claimed but never trained* → new `stained` kind and stage 2 page 3 (required / nullable / text); item 2 retagged to `stained`.

**Improvements accepted:** the 9 p.m. summary variant and item 12 (submission frequency); tempting distractors (date: "Ask Claude to recheck the chat"; item 4 (c) schema sum rule; item 10 (b) larger context window, (d) copying the summary's dates into notes); the compaction premise shown on screen (unlock line, "Where Claude got it", "The order chat" paper); the room's costs (only Paul's table moves Paul); a believable old desk (13 of 30); cents cut from slip-group answers; plain words ("Back to Claude, saying what's off", with the exam term in the rule); the validation table on the handwritten box; page 5's line in the third person; one clock accounting (`clockCost`) across stages; "until they agree" ends with a made-up figure; `mode` applies to every waiting slip; item 8 and item 9 qualifiers; enum-casing caveat recorded in §2.

**Rejected critique:**
- **R1. "Make one day in three short on slots so a wasted slot forces a handwritten slip through."** Rejected. If the slot count tracks the day's slips, the count itself hints how many belong on Paul's table (the reason `handSlots` is written the way it is), and enforcing exhaustion needs a new kit mechanic for a lesson that stages 2 and 3 already make concrete through Paul's minutes. The critic offered the alternative of dropping the stage 1 claim; that is what §1 does.
- **R2. "Replace the summary's third answer with 'Now, live, so it's ready early'."** Rejected as written: it is the same route as "Now, as a live request", so it can't carry its own consequence. The summary has two answers instead. With the deadline variant, choosing between them is a real decision, and rule 2 says "usually 3", not always.

---

## 10. Built (2026-11-29, conversion session)

What landed, and where it departs from the design above.

- **Disputed has one right move on the first step: Paul.** `scripts/check-missions.cjs` requires exactly one right route per item and one right route per rules kind, so "re-read or Paul, both right" (§4, §9.3) can't pass. The re-read stays honest and two-step: it is marked a miss (2 min), and it brings the same slip back "after one re-read" (`consequence(disputed, "repair").follow`), where Paul is right and a second re-read is wrong. The learner still feels the bounded retry; the result explains that the paper's own numbers disagree, which a person at the desk can see and the automatic check can't (stage 2's "once, then Paul" stays the right automated setting).
- **A summary needed tonight is its own rules kind (`tonight`).** The check also requires one right route per kind, so `rules.kinds` has nine kinds (`kindOf`); the concept stays `summary`. By hand, a summary is due tonight on odd picks (about half, never on day 1), not one in three: at one in three "always batch" scored 75% on the cue guesser.
- **The date follow-up uses the date answers** (the day as Claude has it now, recheck the chat, the docket): after the lookup, posting is right and the docket is wrong, so "pick the docket" is no longer always right. The credit follow-up keeps the credit answers for the same reason ("show Claude refunds" is wrong once it reads refunds right).
- **A live Monday summary costs Paul 1 minute** (the check requires every wrong move to cost something). Saturday's `all-live` run: 25/30, Paul 45, 140¢ (over budget, as designed).
- **Every-slip review** costs more than §6 estimated (122 min, 17/30): every posted slip also goes past Paul, and a waiting vendor's is wrong. It still busts his clock.
- **Answer details were trimmed** to keep the work screen near 110 words ("4 min · 3 slots free"; "With the check's message"); summary labels are "Right now, as a live request" / "Put it in tonight's batch" (5 words each).
- **Exam items are new scenarios** (property invoices, a clinic, a travel agency, a freight broker, a pharmacy, a school office, a ticketing desk, a university, a logistics team, a hotel, an insurer, a bank), so nothing in them is the mission's own names or numbers. Median stem 69.5 words (61–81), options 17–24 words (mean 19.6), the right one strictly longest in 0 of 12 by words and by characters, keys a/b/c/d three each, careful-word cue 17%, no 12-word overlap with the banks (rationales included).
- **The room drives its residents** (Inez is resident 0, Paul resident 1; the room no longer makes a second Paul). `LanesScene.move` carries each move (and `leaves` when a vendor is answered or turned away), `view` lights the open stage-2 setting's place. `focus()` always returns a point (the floor's centre, leaning toward the latest move or the open setting) and `zoom` is 1.35. Nothing was checked in the browser.
- **Orientation terms:** "structured outputs" and "few-shot" don't occur in the mission's legacy text, so `check-orientation.cjs` refuses them; "validator" and "nullable" were added, "rehydrate", "re-injected", "join key" and "Batch job" dropped.

## 11. Browser review (2026-11-29, played at 1440×900 and phone)

Played stage 1 (two dated days and two practice days: every kind, both steps of the follow-ups, a wrong answer on three kinds, both hints), stage 2 (all seven pages, a right run and a failing run), stage 3 to the end, and the day's three exam questions (one missed on purpose). Fixed:

- **Three places were out of sight.** By ray from the camera, the batch cart stood under the hall's awning, the docket cabinet behind the ledger board and the example board behind the VENDOR SERVICE sign. They now stand at cart (4.1, −0.1), in front of Paul's table; cabinet (2.2, −3.4), in the gap behind the counter's right end; board (−2.4, −3.0), at the back left (Inez walks there round the kiosk). All seven places now pass the ray test.
- **The intake flag sat under the box** (label 643–762 px against the box's right edge at 716). The camera's centre moved to (0.55, 0.9, −0.1), and the lean after a move is front-to-back only (sideways it slid the intake under the box, or Paul's table off the right edge). The flag is now at 721–853 px on every slip measured.
- **"Docket cabinet" label sat under the top bar; "Example board" label too.** The cabinet move fixed the first; the board label now hangs below its board.
- **Stage 2 showed the page's place under the plan box.** A page's place is now the camera's target, which the layout puts just above the box.
- **The ledger was unreadable** (34 px canvas text, about 7 px on screen) and two pendant lamps hid its clock and close line. It now shows the last four lines at 60 px or more, hangs at z −2.6, clear of the lamps, and the camera looks up at it when the day closes.
- **Copy.** "Paul's table 0 of 4 of slots" became "0 of 4 slots". Stall possessives ("Wu Dumplings's") use `owns()`. The handwritten box now says "handwritten" in its headline (it was only under More details). The follow-up after a fix is tagged with its fix's skill (a docket day was tagged 4.3 "Enforce a schema"). The exam term reads "the Message Batches API" (the kit lowercased it to "message Batches API"). The batch detail reads "up to 24 h". The three-number hint 2 is shorter and no longer scrolls the box. The summary sample in stage 2 no longer claims "You haven't met this yet" forever. Paul's Saturday line no longer says nobody is at the intake while Inez stands there.

Measured after the fixes (words in the box below its top row, at 1440×900, including the numbers line of about 17 words and the intro on the day's first slip): summary 108, mismatch 117, follow-up 112–115, typed 117, handwritten 126, credit 139 (158 as the day's first slip), date 117; with both hints open, 165–183 and no scrolling. Stage 2 pages: 148–185 words including the 27-word page list; no scrolling. Stage 3: 114 before, 129 at the end. Phone: no horizontal scroll; the box scrolls inside itself by about 80 px (stage 1) and 110 px (stage 2).

Still open: the work screen is above the brief's 110-word target on most kinds because of the kit's numbers line and the skill line; the credit box is the longest.

## 12. Second critique round (2026-12-06)

Two cold critiques; what changed (supersedes §10's disputed bullet):

- **Disputed is two steps with the re-read right first.** A disputed slip's first step is kind `mismatch` (right: repair, "Back to Claude for a re-read"); its follow-up after the re-read is kind `disputed` (right: Paul). Review on the first step is a 4-minute miss ("one re-read with the check's message comes first"). A "misread twice" mismatch variant also leads to a `disputed` follow-up. Still nine kinds, one right route each.
- **No pre-answer skill line.** `conceptOf` returns "" until the learner picks, so the skill tag shows only with the result. Confidence slips are tagged `handwritten` (5.5), the typed note is 4.4.
- **Surface cues broken by look-alike counter-variants** that post: a typed slip with a sure-score, boxed handwriting (98 in 100), a stained corner outside the totals, a delivery whose docket agrees, an explicit REFUND. On the cue script every surface rule is now at most about 67% per group; the one 100% rule (freehand → Paul) reads the segment, which is the evidence. A correct freehand total posted is now a 2-minute miss.
- **Paper evidence:** "line misread" mismatches put the misread line on the slip; Carmen's misread has a note; the check's message sits under More details; the shape check has a glossary entry (`shape-check`).
- **Day 1** always has one Monday summary and one tonight summary. Credit and date have no follow-ups; `maxPerShift.credit = 1`.
- **Stage 2** shows only the place, hints end with the exam term (it was printed as the page's skill before choosing); option details are neutral; a ticker shows the latest line while the evening runs. Stage 3's guess result adds the cost rule (4¢ a live read, 2¢ batched, 4¢ a re-read, 4 of Paul's minutes a visit).
- **Exam items:** `q-blank-unreadable` rewritten (4.3, status enum), `q-compaction` is a new airline-refund scenario, the batch window says "can take up to 24 hours", and distractors carry careful words.
- **Numbers (check-lanes):** right plan Saturday 30/30, 44/48 min, 130/135¢ (budget closest); old desk 15/30, 11 wrong totals, 2 wrong days, 88 min, 108¢; until-agree 154¢ with a made-up stake. check-missions on the pack: held at 32/48 min and 82/135¢.

Played at 1440×900 and phone: stage 1 (every variant, both disputed steps), stage 2 (all pages, normal evening 10/10, 16 min), stage 3 to the end (30/30, guess result with the cost line).

## Shared edits

Applied here (targeted, this mission's entries only):
- `lib/claude/orientations/batch-b.ts` `"market-close"`: the orientation text (§4) and terms (above).
- `lib/claude/mission-experiences.ts` `"market-close"` Inez interview: "thirty season summaries for the market committee"; "most aren't wanted before Monday".

For the batch integrator (files this session doesn't own):
- `research/mission-map.md` rollout status: add `| market-close (lanes) | done, answered on the hall floor | done | done | done | |`.
- `scripts/check-missions.cjs` keeps market-close in `singleAnswerDesks` only for the `?work=panel` copy of the exam questions in `components/market-lanes-desk.tsx`; layout A asks through the kit. Nothing in the pack is multi-response, so no change is needed now.
- Kit items from the 2026-12-06 critiques this session can't fix (`components/missions/*`): the end screen's "Read the technical debrief" CTA reads as reading-first (experience-first ethos); on phone, "More details" sits below the answers, so the check's message is under the fold; the recap truncates skill names; the stage-2 run has no loading state before the first line, and the ledger has no callout when a line goes off.
- `scripts/check-missions.cjs` (whole run) currently stops at `night-watch` ("items of kind injected disagree on the right route"); market-close passes alone.
- Optional: portraits for Inez Vega and Paul Kim in `lib/scene/portrait-looks.ts` (shared with market-bulletin's Inez), so the conversation portrait and the 3D resident match by look rather than by name hash.
