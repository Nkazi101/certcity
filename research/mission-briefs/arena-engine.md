# Conversion brief: arena-engine ("Stabilize the event-day agent runtime")

Pack `lib/missions/packs/arena-engine.ts` · logic `lib/missions/arena-engine.ts` · desk `components/engine-desk.tsx` · room `lib/scene/engine-room.ts` (registered in `lib/scene/mission-rooms.ts:109` through `keyed`) · mission id `venue-agent-runtime` · track `developer-professional` (CCDV-P) · Enterprise Center, Event operations desk · people Morgan Ellis (event operations coordinator) and Priyanka Rao (platform engineer).

Prepared 2026-11-29 from a read of the pack, logic, desk, room, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/cutting-table-evaluation.md`, `research/exam-realism.md` and `research/ccdv-p-exam-guide.md`. The first version's day results came from running the pack's own logic (`playSettings` on `normal()` and `big()`) in Node. Revision 2's figures are worked out by hand from `kit.ts:214-223` (spend = `personCents` + `routeCents[route]` per arrival; minutes = consequence minutes + `routeMinutes[route]`). Re-run them after implementation. Nothing was checked in the browser.

### Revision 2 (same day, after review)

What changed and why, so the implementer can see where the first version was wrong:

1. **Worker pair.** Timing no longer tells the pair apart. The worker's own log does ("stopped at its time limit, never finished" against "finished: 0 of 220 free"). Both drafts now have the same shape ("No parking is left in Lot C." / "…in Lot B."), so only the log separates them. The hints and rules were rewritten to match. Telling failure apart by timing is the exact mistake `q-empty` option c marks wrong.
2. **"Try again" is now right somewhere.** A new kind, `policy-unindexed`, pairs with `policy-change`: the new document came in after last night's index run, and running the index again is the fix. It makes the folded "Indexed" fact matter, and it stops learners from rejecting retries on sight. Retrying is not wrong as such (CCDV-P's own sample keys backing off on rate limits as correct; the docs say to *limit* retries).
3. **Cost model.** `routeCents.prompt = 24` (the agent's price, since it is the agent running with an extra line), not 1. Now the bill matches what the consequences say ("six times the script's cost").
4. **Will-call.** The wrong answer for the varied batch is now the bare fixed path ("The usual four-step script in code"). Stage 2 page 3 is a single choice that includes the realistic hand-off ("Script for the usual four steps, handing anything that doesn't fit to the agent").
5. **q-voucher** no longer claims the Agent SDK replays a conversation on resume.
6. **Long-session** gives memory a job (she is back for Saturday's game). It adds the tempting "clear the old lookups only" (new route `clear`) and drops the prompt distractor. **Restart** and long-session now have answer sets where every answer has two parts, so "pick the two-part one" no longer works.
7. **Release** swaps "run the tests again" (the screen already answered it) for the detect-after-the-fact misconception ("to everyone, watching transfers, rolling back if they rise"). **Policy-change** swaps "index again" (right only on the new kind) for "remove last season's version".
8. Plain words replace jargon ("a repeat refund is ignored", "the new instructions, v13", "offline tests"). The second briefing page is cut to one line. Stage 1 labels no longer say "as usual". Answer detail lines are dropped wherever the label already says it.
9. Restart now asks for a decision made *before the next deploy*, which is the only point where the decision is honest.

The rejected parts of the critique are listed at the end of section 8.

---

## 1. Value verdict: **ok** (could be strong after conversion)

### What it trains

CCDV-P has one guide (v1.0, November 2026). There is no December 7 revision for this exam (`lib/claude/december-blueprints.ts:9`, `UpdatedTrack` excludes `developer-professional`), so the crosswalk is the identity. Do **not** pass `december` in `SkillCopy` for this desk.

| Pack code | Guide code (v1.0, the only one) | Guide objective name | Kinds in this mission |
|---|---|---|---|
| 1.1 | 1.1 | Multi-Agent Orchestration | timeout, found-none |
| 1.2 | 1.2 | Durable Execution and State Management | restart |
| 1.3 | 1.3 | Architecture Selection at Scale | fixed-willcall, varied-willcall |
| 1.4 | 1.4 | Context and Memory Architecture | long-session |
| 2.3 | 2.3 | Production MCP and Change Management | release |
| 2.4 | 2.4 | Retrieval and Knowledge Grounding at Scale | policy-change, policy-unindexed (new) |

The mission covers six of CCDV-P's 25 skill statements, from Domain 1 (17%) and Domain 2 (20%), the two heaviest domains. Within those objectives it covers one strand each:
- 1.1: only failure propagation (not supervisor/worker design, delegation boundaries or approval flows).
- 1.2: only checkpoints and idempotency (not surviving a model version change).
- 2.3: only prompt rollout (not MCP deployment, auth, tool/schema versioning or model migration).
- 2.4: diagnosis by stage, ingestion against ranking (not agentic search vs RAG, chunking, citation or uncertainty declaration).

The guide's 2.4 text includes "diagnosing retrieval-quality failures by stage" (`research/ccdv-p-exam-guide.md:94`), and the new pair trains exactly that.

### What a learner gets that a practice question does not

- **The consequence lands on people and money, and it builds up.** A wrong reply puts a guest in Morgan's queue. A replayed refund drops red coins on the journal tray. The will-call bill dial swings to ×4, and the context tank overflows into a puddle. The room keeps every earlier mistake visible, so the learner sees what a system costs, not what one answer costs.
- **Four look-alike pairs that only the evidence separates.**
  - Timeout / found-none: both workers hand back an empty list and the same-shaped draft. Only the worker's log tells them apart.
  - Fixed / varied will-call: both batches arrive at the same window.
  - Ranked low / not indexed: in both, the new policy is missing from the 5 results the agent reads.
  - Long-session has no pair, but "clear only" and "clear and save" sit side by side.

  Telling each pair apart is the judgment the exam's 1.1, 1.3 and 2.4 items test. It is much harder to fake when the two cases sit side by side.
- **Stage 3 runs the same day beside the old runtime.** Revision 2 figures, worked out by hand from the first version's measured run with one re-entry-policy arrival swapped for `policy-unindexed`. The old runtime gets 20 of 27 event-day arrivals wrong and lets guests down 10 times: 61 guests told there was nothing when there was, 3 refunds paid twice, preferences lost twice, an old policy quoted twice. It also runs the will-call bill to ×4.3, costs Morgan's desk 144 minutes against a 30-minute limit and spends $7.56 against $3.40. With sound settings: 27 of 27 right, no harm, 17 minutes, $3.21.

### What is missing or weak

1. **Stage 1 is a lookup, not a decision.** "Which valve does it go through?" offers all seven valves on every item (`engine-desk.tsx:184-188`). Each kind arrives at its own part of the machine, and the card's heading names it ("The parking worker timed out"). So most items are answered by matching the heading to the valve on the same part. The wrong options are mostly irrelevant ("Ranking dial" for a worker timeout), which breaks rule 2: wrong answers must be real misconceptions.
2. **The real misconceptions are missing from the answer set.** The exam's distractor families for these objectives are not routes at all (exam-realism §2: D1 a prompt rule in place of enforcement, "more retries", "re-run the step that already passed"). The pack even uses the rollout valve to stand in for a prompt instruction (`packs/arena-engine.ts:355`). **Change:** add three routes:
   - `again` ("run the step again"): **right** on `policy-unindexed`, wrong on the worker pair and on `policy-change`.
   - `prompt` ("add a line to Claude's instructions"): wrong on restart and will-call only.
   - `clear` ("clear old tool results only"): wrong on long-session.

   Each gets its own consequence per kind (section 4). No new route appears on every kind, and `again` is right on one kind and wrong on others, so no answer can be thrown out on sight.
3. **found-none's right answer is filed under the wrong idea.** Its correct route is `agent` ("Diverter to the agent's mixing tank: the agent decides each next step"), which is the workflow-vs-agent valve. But found-none's lesson is 1.1 (a finished search with no results is a real answer, so pass it on), not 1.3. In stage 1 the answer must read as "send the draft reply". In stage 2 it belongs on the same page as the timeout, not on the diverter.
4. **Stage 2 is stage 1 again.** It is eight `<select>` rows of seven valves each (`engine-desk.tsx:257-264`). A real runtime's standing settings are not "which valve per kind". They are contracts and policies:
   - what a worker's reply carries
   - how a session picks up after a restart
   - which pickups the script handles
   - what happens when a conversation fills
   - how a prompt ships
   - how new documents reach search, and how results are ranked

   Section 5 maps the per-kind `Settings` record onto those six pages with one added key.
5. **Speakers give the pairs away.** `people.why` sends found-none and varied-willcall to Morgan but timeout and fixed-willcall to Priyanka (`packs/arena-engine.ts:566`). If the speaker changes, the learner can tell the pair apart without reading the evidence. Both members of each pair need the same speaker.
6. **Day one teaches one side of each pair.** `unlockOrder` opens with fixed-willcall, timeout and restart (`:513`). The contrasting halves (varied, found-none) wait for day two, so a learner on day one can answer "workflow" and "status" every time without telling anything apart. Teach the pairs together (contrasting cases).
7. **No hints, no rule after a right move, no Continue, no person speaking per item, no exam terms faded in.** The work screen today shows the card, four facts, a quote, up to three context papers and seven valve buttons with details: well over 200 words before the first action.
8. **Wording that misleads about Claude** (section 2). Three things are framed today as facts of "the harness", and each is wrong about Claude: the API does not drop the oldest turns; Agent SDK `resume` does not replay tool calls; context editing keeps the most recent tool results. They must be framed as this venue's own (old) runtime. The same fault was in `q-voucher`'s stem (#27).
9. **The exam bridge is short and keyed by length** (section 7). Stems have a median of 51 words (CCDV-P samples: 77) and options average 13.9 words (samples: 20.5). The correct option is strictly the longest in 9 of 11 items.

The premise and kinds are on-blueprint and worth keeping. No kind should be cut. The long-session lesson must not imply compaction is wrong: Anthropic's docs call server-side compaction "the primary strategy" for long conversations, and the memory tool page recommends compaction plus memory. Our scenario (70% of the window is stale tool output, and facts that must outlast the session) is the case the docs name for tool result clearing plus memory. So context editing plus memory stays the right answer, and compaction is never offered as a wrong one.

---

## 2. Fact check

Verdicts are against official docs, fetched 2026-11-29 (rows 27–32 re-fetched for revision 2). "Scenario" means the claim is a made-up fact about the venue. That is fine as long as it is not worded as a fact about Claude.

| # | Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|---|
| 1 | A tool failure should come back as data the caller can read, not as an empty result | pack `:82`, `:375`; logic `:26` | correct | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls (`is_error`: "Set to `true` if the tool failed or the call was invalid"; "Write instructive error messages… so Claude can recover or adapt without guessing") | Concept note adds: "In the API, a failed tool call comes back as a `tool_result` with `is_error: true` and a message saying what went wrong; between our workers and the orchestrator, a status and an error field do the same job." |
| 2 | "Subagents share nothing implicitly" | pack `:375` | correct | https://code.claude.com/docs/en/agent-sdk/subagents ("The only content you pass from parent to subagent is the Agent tool's prompt string"; "only its final message returns to the parent") | Keep. |
| 3 | A timeout that comes back as `[]` reads as "none" | pack `:183`, `:82` | scenario (this venue's harness) | Agent SDK subagents page: "An API error that ends the subagent early, such as a rate limit, is never delivered as its result." The SDK does not turn a failure into an empty list. | Always "**our harness** hands the orchestrator an empty list". Never word it as Claude or SDK behaviour. |
| 4 | "S-88 resumed from its first message and called issue_refund again" | pack `:92`, `:300`, `:403` | misleading as worded | https://code.claude.com/docs/en/agent-sdk/sessions ("Returning to a session means the agent has full context from before"; resume restores the conversation, it does not re-run tool calls) | Make it the old runtime's own behaviour: "Our runtime restarts a session by sending the guest's first message again, so the agent works the refund out a second time and calls issue_refund again." |
| 5 | Sessions kept on a container's local disk can't be resumed elsewhere; keep them outside the process | pack `:92`, `:391` | correct | sessions page ("Session files are local to the machine that created them"; a `sessionStore` adapter "mirrors transcripts to your own backend and another host can resume them") | Keep. The concept note may add: "In the Agent SDK, a session store keeps sessions outside the container." |
| 6 | Idempotency keys turn a replayed side effect into a no-op | pack `:92`, `:406` | correct general practice; Anthropic docs are silent on idempotency keys for your own tools | unverified in Anthropic docs; matches guide 1.2 wording (research/ccdv-p-exam-guide.md) | Keep as engineering practice. Never attribute it to a Claude API feature. |
| 7 | "The model can't see what the payment system already did" | pack `:92`, `:405` | correct (the model sees only what is in its context) | https://platform.claude.com/docs/en/build-with-claude/context-windows | Keep. |
| 8 | Workflows run fixed steps in code; agents choose their next step; agents cost more and suit tasks that need flexibility | pack `:97`, `:102`, `:423` | correct | https://www.anthropic.com/engineering/building-effective-agents ("Workflows are systems where LLMs and tools are orchestrated through predefined code paths… Agents… dynamically direct their own processes") | Keep. |
| 9 | 92% on four tool calls, six times the pipeline's cost | pack `:97` | scenario | n/a | Keep, and make the bill match: `routeCents.agent = prompt = 24`, `workflow = 4` (exactly ×6). |
| 10 | "When the window fills the harness drops the oldest turns" | pack `:224`, `:108`, `:323`, `:439` | misleading as worded (reads as Claude behaviour) | context-windows page (input over the window returns a 400 "prompt is too long"; "server-side compaction is the primary strategy for context management") | "When it fills, **our app** trims the oldest turns." Same in the proof question stem: "The team's harness trims the oldest turns…". |
| 11 | Context editing clears stale tool results | pack `:108`, `:442` | correct | https://platform.claude.com/docs/en/build-with-claude/context-editing (`clear_tool_uses_20250919` clears tool results once context grows past your threshold) | Keep. |
| 12 | `clear_tool_uses` | logic `:30` | imprecise | same page: strategy type `clear_tool_uses_20250919`, beta header `context-management-2025-06-27` | "tool result clearing (`clear_tool_uses_20250919`)". |
| 13 | "The drain cleared the lookup before the agent read it" | pack `:291` (found-none, drain) | wrong | same page: "The API removes the oldest tool interactions first"; `keep` defaults to 3 tool uses | The drain is no longer offered on found-none. Delete the text. |
| 14 | "The drain cleared the record of the refund call, and the agent issued it again" | pack `:303` (restart, drain) | misleading | same page: "By default, only the tool results are cleared while keeping Claude's original tool calls visible" | Not offered on restart in the new design. Delete the text. |
| 15 | The memory tool keeps what must outlast the window | pack `:108`, `:447` | correct | https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool (files "that persist between sessions"; client-side; `memory_20250818`) | Keep. This is now the job memory does in the scenario (Saturday's game). |
| 16 | Raising max_tokens only changes the output; it doesn't shrink the input | pack `:108`, `:441`, `:456` | correct | context-windows page | Keep. |
| 17 | Context editing for stale tool results, compaction for a long conversation, memory for lasting facts | pack `:454`, `:459` | correct | https://platform.claude.com/docs/en/build-with-claude/compaction; memory-tool page ("compaction keeps the active context small…, and memory preserves the information that must survive summarization") | Keep. Never present compaction as wrong anywhere in the mission. |
| 18 | The long-session note names only context editing and memory | pack `:108` | incomplete | context-windows page ("server-side compaction is the primary strategy") | Add one clause: "Compaction would summarize the whole conversation; here the clutter is old tool results, which context editing clears exactly." |
| 19 | A prompt release should be a version, shipped to a small share first, gated on a metric, rolled back by flag | pack `:113`, `:471` | unverified in Anthropic product docs; matches CCDV-P guide 2.3 ("prompt versioning, and progressive rollout with rollback") | research/ccdv-p-exam-guide.md | Keep, citing the guide, not a product feature. |
| 20 | v12 doubled transfers; 40-minute redeploy | pack `:113` | scenario | n/a | Keep. |
| 21 | An effective-date signal in ranking puts the current policy first | pack `:117`, `:479` | unverified in Anthropic docs; sound practice and inside guide 2.4 ("reranking", "diagnosing retrieval-quality failures by stage") | https://www.anthropic.com/news/contextual-retrieval (reranking described; no date signal mentioned) | Keep, worded as a ranking signal the team adds ("rank documents in effect today above older versions"), not a Claude feature. |
| 22 | A prompt saying "prefer recent documents" can't surface a chunk the model never sees | pack `:117`, `:355`, `:477` | correct (follows from how context works) | context-windows page | Keep in the concept note and in `q-bag`. It is no longer a stage-1 answer on the policy pair (section 4.6). |
| 23 | Keyword (BM25) search catches exact codes that embeddings blur; reranking lifts the right chunk | pack `:489-495` (q-fares) | correct | contextual-retrieval post ("embedding models… can miss crucial exact matches"; BM25 suits "unique identifiers") | Keep. |
| 24 | q-fares option c rationale: top 50 would bury the rule "among 49 competing chunks" | pack `:491` | questionable | the contextual-retrieval post found that passing the top 20 chunks worked better than fewer | Reword: "It raises cost on every question and leaves the ranking fault in place; the current rule still competes with the stale one." |
| 25 | "Retrying until it answers stalls every reply" / a 60-second timeout makes every guest wait longer | pack `:82`, `:369`, `:372` | correct (judgment; a parallel fan-out finishes with the slowest worker) | subagents page ("finish in the time of the slowest one rather than the sum") | Keep. Always word it as retries *without a limit*. |
| 26 | After `is_error`, "Claude might then call the tool again… so limit how many retries your loop allows" | (supports the `again` consequence) | correct | handle-tool-calls page | Use in the timeout `again` consequence: retrying without a limit stalls the reply. **Retrying is not wrong as such.** It is right on `policy-unindexed`, and the CCDV-P sample keys backing off on rate limits as correct (research/ccdv-p-exam-guide.md:147). |
| 27 | q-voucher: "built on the Agent SDK… 12 sessions resumed by replaying their whole conversation" and issued duplicate vouchers | pack `:391` | **wrong** (the first version passed it; that was a mistake) | sessions page ("Returning to a session means the agent has full context from before") | Drop "built on the Agent SDK". The team's own restart script re-sent each session's first message (section 7). |
| 28 | Restart `prompt` consequence (v1): "Claude… saw no reply to the refund" | brief v1 §4.2 | wrong mechanism | handle-tool-calls page (add "one `tool_result` block for each `tool_use` block… even if the tool failed"; otherwise the error "tool_use ids were found without tool_result blocks") | In v2 the prompt answer starts *from the first message*, so the new conversation holds no refund call at all. Claude, asked, can only say it hasn't refunded. In the concept note: "If a session picks up with the refund call still open, our runtime must answer that call; re-sending it with the same key gets “already paid” back." |
| 29 | Long-session v1: memory needed to keep preferences stated in early turns | brief v1 §4.4 | wrong scenario | context-editing page ("By default, only tool results are cleared"; user turns are outside its scope) | Clearing alone would keep her turns. v2 gives memory a job: she is back for Saturday's game, a new conversation. Clear-only becomes the tempting wrong answer. |
| 30 | Prompt caching: the cache follows tools → system → messages; a change at one level invalidates that level and everything after it | §7 new item | correct | https://platform.claude.com/docs/en/build-with-claude/prompt-caching ("Changes at each level invalidate that level and all subsequent levels"; changing tool definitions invalidates all three; `tool_choice` invalidates system and messages) | The key is "add the instruction as a later message". Distractors come from the table: edit the system prompt, change tool definitions, change `tool_choice`. Do not mention mid-conversation `system` messages (model-specific; the page says the exception "doesn't apply to Claude Sonnet 5"). |
| 31 | Sessions can be rebuilt from saved app state instead of transcripts | §7 new 1.2 item | correct for across-hosts; model-version specifics **unverified** | sessions page ("Don't rely on session resume. Capture the results you need… as application state and pass them into a fresh session's prompt. This is often more robust") | Use this sentence as the item's anchor. Mark the model-change angle unverified. |
| 32 | Re-running an index fixes a document added after the last run | new kind | scenario + general practice | unverified in Anthropic docs; inside guide 2.4 "diagnosing retrieval-quality failures by stage" | Keep worded as our search's nightly index run, not a Claude feature. |

---

## 3. What the room shows and must keep

**Way of answering.** Today it is way 2 (one vocabulary of seven valves on every item). After conversion it is way 1: three worded answers per kind, drawn from the pack's routes, with the room showing the consequence. The answer is **not** a place here. For most kinds only the right answer sits on a distinct machine part (the journal for restart, the rollout valve for release), so labelling answer places in the room would give the answer away. Use `RoomChoices` only for its `flag`, which marks where the item reaches the engine. The flag label is the part's plain name ("Lookups", "Payments", "Pickups", "Conversation memory", "New instructions", "Document search"), so the camera names each part when its first item arrives. Only on the will-call pair, also label the two places all three answers act at (workflow pipe, agent tank), since there every answer has a place.

**What the room carries of the lesson.**
- **Splitter.** The worker dials read OPEN, FULL (honest empty), FAILED (honest failure), NONE (harm: "none" over an open lot) and WAIT. The dial teaches the timeout / found-none pair: the same `[]` becomes FAILED or FULL depending on the right move.
- **Journal.** The ledger reads KEYED ONCE n / PAID TWICE n, with red coins stacking on the tray.
- **Diverter.** The wheel turns toward the workflow pipe or the agent tank, the agent paddle churns faster with load, the WILL-CALL BILL dial runs ×1 to ×6, and a stuck lamp lights at the join when varied pickups hit the fixed pipe. With `prompt` the wheel turns to the tank, and the bill shows it.
- **Context tank.** The level rises through the hours and overflows into a puddle when preferences are lost. The memory flask glows when they are saved. The drain runs. **New:** a SATURDAY tag on the flask lights green when memory holds the wishes and red on `clear`, where the tank is fine but the flask is empty.
- **Rollout.** The wheel turns with the percentage, the TRANSFERS dial has a red tell-tale needle at the day's peak, and the FLAG lever swings back on a rollback. On `status` (watch and roll back) the needle climbs and a REDEPLOY 40 MIN sign lights instead of the lever.
- **Feed.** The ranking dial (1 to 20, top 5 green) has its needle at the current policy's rank, and a plate reads ANSWERED: CURRENT / OLD VERSION / NO ANSWER. **New:** an INDEXED lamp beside the dial. On `policy-unindexed` the needle parks off the scale and the lamp is dark until `again` re-runs the index, when the lamp lights and the needle drops into the green.
- **Guest desk.** Up to nine guests queue at GUEST DESK · TRANSFERS: harm shown as a queue of people.

**Must survive.** The cumulative gauges (each failure has its own gauge, and none resets within a day), the clock (event-day hours drive the context tank), the guest queue, the stage-3 run beside the old runtime, and the hidden `good` flag on releases (nobody knows whether a prompt behaves before it ships; the right move holds either way).

**Known wiring faults to fix in the conversion.**
- `EngineScene.day` is never drawn (`engine-room.ts:26`). Draw it on the frame sign (replace the second line of the static "GUEST AGENT · ENGINE ROOM" plate) or drop the field.
- The splitter flash always uses the parking lamp (`engine-room.ts:442`, `partLamp.splitter = branches.parking.lamp`). Add `worker?: Worker` to `EngineScene.latest` and flash `branches[latest.worker].lamp`.
- `keyed()` in `mission-rooms.ts:81-86` drops `residents`, `focus`, `zoom` and `drivesResidents`. The engine room needs all four (below).

**The people's actions (rule 6: they act out the work).** Morgan is resident 0, standing at (−1.08, −0.18). Priyanka is resident 1, seated at (2.23, 2.90) (`engine-room.ts:16-17`). Script them in the room with `Routine` from `lib/scene/routine.ts`, as `catalog-room.ts:335-360` does.
- **Priyanka** stays on her stool while nothing is happening. When `latest` changes, she stands, walks to the part it went through and works it, then walks back. Paths stay in front of the frame (z ≥ −2.0) and clear of the desks listed at `engine-room.ts:13-16`.

  | Part | Where she stands | What she does |
  |---|---|---|
  | Diverter | (1.25, −2.0), facing the wheel | turns the diverter wheel |
  | Drain | (4.8, −1.9) | turns the drain valve |
  | Rollout | (5.15, −0.3) | pulls the FLAG lever on a rollback; start the lever's swing when she arrives, not before |
  | Feed | (4.7, 1.1) | taps the ranking dial, or presses the INDEX button on `again` |
  | Journal | (0.1, −1.9) | reads the journal ledger |
- **Morgan** faces the guest queue. When a move harms guests (`latest.harm`), she turns to the front guest and plays a talking clip (`act("Idle_Talking_Loop")`) for about 6 seconds. When a right move clears a worry, she nods toward the machine. On a release that doubled transfers she takes the desk phone pose (reuse `work(…, "type")` at the desk if no phone clip exists).
- **The queue.** The front guest steps up to Morgan when she talks, and the line shuffles forward one place when she finishes. New guests appear at the back. Today they are static figures that appear and vanish.
- **Camera.** Return `focus()` = the point of the part the current item reaches, and `zoom` ≈ 1.6. Points (room coordinates): splitter (−1.5, 1.6, −2.75); journal (0.1, 1.3, −2.27); diverter (2.35, 1.4, −2.75); context (4.5, 1.5, −2.75); rollout (4.7, 1.6, −0.9); feed (4.7, 1.6, 0.45).

---

## 4. Stage 1 design (by hand, `TalkHand` with a `HandStory`)

### Shared shape

- `HandStory.title` "The engine room"; `open` "Start the engine"; `nextLabel` "Next".
- `intro` (shown above the first item): "Things reach the event agent through the day. For each one, you decide what the agent does. The engine behind shows what happens." (24 words)
- `returning`: "Things are reaching the engine again. Same job: decide what the agent does with each."
- `inRoom: true`. `custom` renders `RoomChoices` with `flag = { label: partName(partOf(item.kind)), at: partPoint(partOf(item.kind)) }` and the three answers below. `place` is set only on the will-call pair (section 3).
- `watch`: "Watch the engine: the gauge where it landed shows what happened."
- `readings(done)`: one reading, shown only when non-zero: `${harm} ${harm === 1 ? "guest let down" : "guests let down"}`, bad.
- `scene`: fold `done` into `gaugesOf(handled)`, and add `current: partOf(current.item.kind)` so the camera comes in on it.
- Answer order: rotate the three answers by `item.variant % 3` (add `variant: pick` to `EngineItem` in `itemFor`, as night-watch does), so the right answer is not always in the same slot.
- `missNote`: the concept note, in the corrected words below.
- **Answer detail lines:** none by default. Add one only where it carries a fact the label lacks. This keeps the long-seed items (S-102, "Sections 112 and 114", "Aiyana Brooks") under 110 words.
- **Speakers** (rule: look-alike pairs share one). Change `people.why` in the pack to
  `why: (concept) => concept === "fixed-willcall" || concept === "varied-willcall" || concept === "policy-change" || concept === "policy-unindexed" ? morgan : priyanka`.
  Morgan: the will-call pair and the policy pair. Priyanka: the worker pair, restart, long-session and release.
- **New routes** in the pack (`Route` union and `routes`):
  - `again` = "Run the step again"
  - `prompt` = "Add a line to Claude's instructions"
  - `clear` = "Clear old tool results only"
- **Day costs:**
  - `routeCents.again = 3` (a re-run or re-index), `routeCents.prompt = 24` (the agent's price; it *is* the agent, with one more line), `routeCents.clear = 1` (as `drain`).
  - `routeMinutes.again = 1`.
- **Where each new route appears:**

  | Route | Kinds it appears on | Right on |
  |---|---|---|
  | `again` | worker pair, policy pair | `policy-unindexed` |
  | `prompt` | restart, will-call pair | never right |
  | `clear` | long-session | never right |

  `prompt` is never right, but it shows on 2 of 6 answer sets and is worded differently each time. Throwing it out leaves two answers, both plausible (see "Rejected critique").
- **No "as usual" / "as now" in stage-1 labels.** Those markers belong only on stage 2's starting setting, where the kit's `today` means it.

The box for every kind has:
- `kind`: the box label
- `headline`: the one large thing
- at most two `lines`
- everything else under `papersLabel: "More details"` (the remaining pack lines, the guest quote and `pack.context` papers)

### 4.1 Worker pair: `timeout` and `found-none` (shared speaker, box shape, question, answers and hints)

**Speaker** Priyanka. Line template (22 words):
`The ${worker} worker just came back on ${place} with nothing. The agent is about to answer ${guests} guests asking ${ask}.`
with `ask` = parking: "where to park"; accessibility: "for step-free seats"; seat: "for seats".

**Evidence** (same shape for both kinds; only the log line differs)
- Box label: `What the ${worker} worker sent back`
- Headline: `Nothing: an empty list`
- Fact (one): `The worker's own log` →
  - timeout: `stopped at its time limit; the search never finished`
  - found-none: `search finished: ${found}` (parking "0 of 220 spaces free"; accessibility "0 step-free seats free in Section 112"; seat "no two seats together in Section 230")
- More details: "Waiting: N guests", "Platform rules", "Worker: ${worker} subagent". The live count paper (`${place} · live count: ${truth}`) appears **only after the answer**, in the result, so the decision rests on what the runtime could know. Do not put the run time (10 s / 1.2 s) anywhere on the work screen: timing is a guess, as `q-empty` option c teaches.

**Question** (shared): `What should the agent tell these ${guests} guests?`

**Drafts: the same shape in both kinds.** Change `timeouts[].reply` and `empties[].reply` (`packs/arena-engine.ts:125-135`):

| Seed | timeouts draft | empties draft |
|---|---|---|
| parking | "No parking is left in Lot C." | "No parking is left in Lot B." |
| accessibility | "No step-free seats are left in Sections 112 and 114." | "No step-free seats are left in Section 112." |
| seat | "No seats are left in the upper bowl." | "No pairs of seats are left in Section 230." |
| parking (4th) | "No parking is left in Lot B." | — |

A worker that handed back `[]` can only produce "none", so neither draft names somewhere else to go.

**Answers** (label → route)
| Label | Route | Words |
|---|---|---|
| `Send its draft: “${reply}”` | `agent` | 9–13 |
| `“We couldn't check ${what} just now. Please ask again shortly.”` | `status` | 10–11 |
| `Hold the reply and ask the worker again until it answers` | `again` | 11 |

`what` = parking / step-free seats / seats. Checked per seed: on found-none the draft (right) runs 10–11 words against 10–11 and 11, so it is never strictly the longest. On timeout the longest label is the wrong draft (13 words, "Sections 112 and 114"), and the right status label (10–11) ties with or is shorter than `again`.

**Hints** (the same two for both kinds)
1. "Look at the worker's own log: did its search finish?"
2. "An empty list from a search that finished means none. From one that stopped early, nobody knows yet."

**Rule after a right move**
- timeout: "It never finished, so nobody knows: say the lookup failed, never “none”. The reply must carry that status so the agent never has to guess. (Exam term: subagent output with a status and an error.)"
- found-none: "It finished and found none: that's a real answer, so pass it on. Its reply said “finished”, so the agent didn't have to guess."

**Consequences** (replace the `consequence` texts for these kinds; minutes and stake as today unless stated)
- timeout · `status` (right): `Guests heard “We couldn't check ${what} just now.” ${place} had ${truth}, and they found it when they asked again a minute later.`
- timeout · `agent`: `The agent sent “${reply}” ${guests} guests believed it, while ${place} had ${truth}.` (8 min, stake)
- timeout · `again`: `The agent held every reply and asked the ${worker} worker again, with no limit. It ran out of time twice more, and ${guests} guests waited half a minute for no answer at all.` (6 min, no stake)
- found-none · `agent` (right): `Guests heard “${reply}” ${place} really had ${truth}.`
- found-none · `status`: `Guests heard the lookup failed, though ${place} really had ${truth}. ${guests} came to Morgan's desk for an answer the agent already had.` (5 min)
- found-none · `again`: `The agent asked again: still nothing, still ${truth}. ${guests} guests waited twice as long for the same answer.` (3 min)
- Gauges: timeout `again` and found-none `again` → WAIT with harm (already the fallback branch at `arena-engine.ts:137`).

Concept note (timeout), corrected: "The worker stopped at its time limit, and our harness handed the agent an empty list, which reads as “none”. That's how 31 guests heard there was no parking. A worker's reply has to say whether it finished: a status and an error field. (In the API, a failed tool call comes back with `is_error: true`.) Retry with a limit, never until it answers."

### 4.2 `restart`

**Speaker** Priyanka (26 words): `The 14:02 deploy will restart the agent mid-conversation. Last deploy, ${session} was halfway through a $${amount} refund. Before it ships, decide how sessions like it pick up.`

**Evidence**
- Box label: `${session}'s last saved step, last deploy`
- Headline: `Refund of $${amount}: sent to the payment system, no answer back yet`
- Fact: `The guest asks` → `“Did my refund go through?”`
- More details: "Tool: issue_refund", the restart log, "Platform rules" (a payment may run once per order), "Restarted by: ${cause} at ${clock}".

**Question**: `How should sessions like ${session} pick up after a restart?`

All three answers have two parts, and they have equal lengths:
| Label | Route | Words |
|---|---|---|
| From its last saved step; a repeat refund is ignored | `journal` | 10 |
| From its first message, with the whole chat sent again | `agent` | 10 |
| From its first message, after asking Claude if it refunded | `prompt` | 10 |

**Hints**
1. "Look at the last step: the refund was sent, but did an answer come back?"
2. "Only the payment system knows if it paid. A fresh conversation, or Claude reading one, can only guess."

**Rule after a right move**: "Saved steps outside the agent, and a key on every payment, so the payment system ignores a repeat. (Exam terms: session persistence, checkpoints, idempotency keys.)"

**Consequences**
- `journal` (right): `At the deploy, ${session} picked up from its last saved step. Our runtime re-sent the refund with the same key, and the payment system answered “already paid”: $${amount}, once.`
- `agent`: `Our runtime sent the guest's first message again. The agent worked the refund out a second time and called issue_refund: $${amount} paid twice.` (10 min, stake)
- `prompt`: `Sent from its first message, the new conversation had no record of the refund. Asked whether it had refunded, Claude said no and called issue_refund again: $${amount} paid twice.` (10 min, stake)

Concept note, corrected: "Our runtime restarted ${session} by sending its first message again, and the agent called issue_refund a second time. Keep the session outside the process, pick up from the last saved step, and give every step that changes something a key the payment system checks, so a repeat does nothing. Claude can't see what the payment system already did."

### 4.3 Will-call pair: `fixed-willcall` and `varied-willcall` (shared speaker, box shape, question, answers and hints)

**Speaker** Morgan (19 words): `${requests} guests are at the will-call window for their tickets. The agent is about to work out each pickup.`

**Evidence**
- Box label: `What the traces show for these pickups`
- Headline: fixed: `The same four steps, in the same order, every time`; varied: `Different steps each time: ${variation.what}`
- Facts: `Share of will-call` → `92%` / `8%`; `Through the agent, they cost` → `six times a fixed script` (the same on both)
- More details: the usage traces paper, the guest quote, "Requests: N pickups".

**Question** (shared): `How should these ${requests} pickups run?`

| Label | Route | Place in the room | Words |
|---|---|---|---|
| The usual four-step script in code | `workflow` | "Workflow pipe" at (2.35, 1.8, −2.75) | 6 |
| Through the agent, which picks each next step | `agent` | "Agent tank" at (2.4, 0.9, −2.27) | 8 |
| Through the agent, told to follow the four steps | `prompt` | "Agent tank" (same place; `side: "down"`) | 9 |

No detail lines; the cost is in the facts. Here all three answers act at a place, so the places are labelled. Nothing else is labelled on this pair. The workflow label is the bare fixed path, with no "calling Claude where needed", so it cannot be read as handling a mismatch.

**Hints** (shared)
1. "Look at the steps these pickups take. Are they the same every time?"
2. "Steps that never change belong in code. The agent earns its cost where the next step depends on what it finds."

**Rule after a right move**
- fixed: "Same four steps every time, so code runs them at a sixth of the cost. (Exam term: a workflow, chosen from production traces.)"
- varied: "The next step depends on what it finds, so the agent runs these. (Exam term: keep the agent where the path varies.)"

**Consequences**
- fixed · `workflow` (right): `${requests} pickups ran down the workflow pipe: the four steps in code, at a sixth of the agent's cost.`
- fixed · `agent`: keep today's text (`:311`).
- fixed · `prompt`: `The agent stuck to the four steps, but still as an agent: a model call to choose each step, at six times the script's cost.` (4 min). Billed at 24¢, the same as `agent`.
- varied · `agent` (right): `The agent ${variation.done}.`
- varied · `workflow`: `The four-step script stopped at ${variation.what} and sent ${requests} guests to Morgan's desk.` (keep today's minutes, `:316`)
- varied · `prompt`: `Told to stick to four steps, the agent stopped at ${variation.what} and sent ${requests} guests to Morgan's desk.` (8 min)
- Gauges: `prompt` counts as the agent tank for cost (×6); varied `prompt` adds to `stuck`, like varied `workflow`.

### 4.4 `long-session`

**Speaker** Priyanka (25 words): `${holder} has been talking to the agent since noon, and she's back for Saturday's game. Her conversation is about to run out of room.`

**Evidence**
- Box label: `What fills ${firstName}'s conversation`
- Headline: `${used}% old seat-map lookups`
- Facts: `She said in her first ten minutes` → `${prefs}`; `Season holder` → `back Saturday, in a new conversation`
- More details: the usage paper; "When it fills: our app trims the oldest turns"; her quote ("Same as I said at the start, please."); "Platform rules" (now: "Season holders' preferences must carry over to their next game"); and a Glossary peek on "context window" for the phrase "run out of room".

**Question**: `How should ${firstName}'s conversation make room?`

Two of the three answers have two parts and share a shape, and the decision rests on Saturday:
| Label | Route | Words |
|---|---|---|
| Clear the old lookups and save her wishes to memory | `drain` | 10 |
| Clear the old lookups and keep her wishes in the chat | `clear` | 11 |
| Let it fill, and our app trims the oldest turns | `agent` | 10 |

**Hints**
1. "What is filling the conversation, and what in it has to last until Saturday?"
2. "Old tool results can be cleared. Anything that must outlast this conversation needs a place outside it."

**Rule after a right move**: "Old lookups cleared to make room today, her wishes saved for Saturday. (Exam terms: context editing clears old tool results; the memory tool keeps what must outlast the session.)"

**Consequences**
- `drain` (right): `The old seat maps were cleared and ${firstName}'s wishes went to memory. Hour four: still “${prefs}”. Saturday, a new conversation read them back.`
- `clear`: `The old seat maps were cleared and her turns stayed, so today went fine. Saturday was a new conversation with none of it: she had to say “${prefs}” all over again.` (4 min, stake: it breaks the platform rule)
- `agent`: `The conversation filled and our app trimmed the oldest turns. ${firstName}'s wishes went with them: hour four ignored “${prefs}”.` (6 min, stake)

Concept note, corrected: "By hour three, 70% of the conversation is old seat-map results. Context editing clears old tool results and leaves her own turns, which is enough for today. Saturday is a new conversation, so what must carry over goes in the memory tool. (Compaction would summarize the whole conversation; here the clutter is old tool output.) Trimming the oldest turns drops her wishes. Raising max_tokens only changes the reply's length."

### 4.5 `release`

**Speaker** Priyanka (24 words): `The new instructions, ${version}, are about to go live: ${change}. They passed our offline tests, and about 4,000 guests are talking to the agent.`

**Evidence**
- Box label: `The new instructions, ${version}`
- Headline: `${capital(change)}`
- Facts: `Offline tests` → `passed (v12 passed them too)`; `Last release, v12` → `doubled transfers; 40 minutes to undo`
- More details: the release history paper, "Platform rules" (reversible in under a minute), "Prompt version: ${version}".

**Question**: `How should ${version} go live?`

| Label | Route | Words |
|---|---|---|
| To 5% of guests first, with an off switch | `rollout` | 9 |
| Into the live prompt, for everyone at once | `agent` | 8 |
| To everyone, watching transfers and rolling back if they rise | `status` | 10 |

`status` stands in for "watch and report". It is internal only; the label is per kind.

**Hints**
1. "Offline tests passed v12 too. What could only live guests show?"
2. "Ship to a few first, with a number that stops it and a switch back that needs no redeploy."

**Rule after a right move**: "A small share first, a number that stops it, a switch back in seconds. (Exam terms: prompt versioning, progressive rollout, rollback by flag.)"

**Consequences** (`good` stays hidden until the result)
- `rollout` (right): keep both texts (`:333-334`).
- `agent`: lead `${version} went into the live prompt.`, then today's good/bad endings (`:344-345`).
- `status` (new, replaces the "test again" answer):
  - bad: `${version} reached everyone. Transfers to Morgan's desk rose within minutes and were spotted, but rolling back meant the 40-minute redeploy.` (25 min)
  - good: `${version} reached everyone and held. Had it gone wrong, rolling back would have taken the 40-minute redeploy.` (6 min)
  - Both go against the platform rule, so both are wrong.

### 4.6 Policy pair: `policy-change` and `policy-unindexed` (new; shared speaker, box shape, question, answers and hints)

**New kind `policy-unindexed`** (objective 2.4). Seeds (`unindexed` in the pack):
| doc | question |
|---|---|
| outside-food policy | "Can I bring my own water bottle?" |
| camera policy | "Can I bring my camera in?" |
| parking-payment policy | "Can I pay for parking at the gate?" |

`rightRoute` = `again`.

**Speaker** Morgan (24 words, shared): `The ${doc} changed this morning. A guest is asking “${question}”, and the agent is about to look it up and answer.`

**Evidence** (same shape)
- Box label: `The new ${doc} in our search`
- Headline: policy-change `${rank}th of 20 results`; policy-unindexed `Not in the results`
- Facts: `In the search index` → policy-change `yes, since the 08:00 run`; policy-unindexed `no: last run 02:00, before it was added`. And `The agent reads` → `only the top 5 of 20` (both).
- More details: the retrieval log paper; "Last season's version: ranks 2nd"; "Document: ${doc}, effective today".

**Question** (shared): `What should change before the agent answers?`

| Label | Route | Words |
|---|---|---|
| Rank documents in effect today above older ones | `rank` | 8 |
| Run the index again, then answer | `again` | 6 |
| Remove last season's version from the index | `drain` | 7 |

`drain` here means "clear what's old". It is internal; the label is per kind. Right: `rank` on policy-change, `again` on policy-unindexed. In each kind the right answer is not the longest.

**Hints** (shared)
1. "Look at whether the new policy is in the search index at all, and where it ranks."
2. "Search can't rank what isn't indexed, and the agent reads only the top 5. Fix the stage where the policy gets lost."

**Rule after a right move**
- policy-change: "In the index but below the cut, so the fix is the ranking: today's policy makes the top 5. (Exam term: a reranking signal, a fix at the retrieval stage.)"
- policy-unindexed: "It wasn't in the index yet, so running the index again was the fix. A retry is right when the step itself never ran. (Exam term: diagnosing retrieval failures by stage.)"

**Consequences**
- policy-change · `rank` (right): keep `:348`.
- policy-change · `again`: `It was already indexed, so indexing it again changed nothing. It stayed ${rank}th of 20, outside the top 5, and guests were quoted last season's.` (5 min, stake)
- policy-change · `drain`: `Last season's version came out of the index. The new one climbed only to 13th of 20, still outside the 5 the agent reads, so it found no ${doc} and sent guests to Morgan's desk.` (5 min, no stake)
- policy-unindexed · `again` (right): `The index ran again and picked up the new ${doc}. It came up 2nd, reached the top 5, and guests were quoted today's policy.`
- policy-unindexed · `rank`: `Ranking can only order what's in the index. The new ${doc} wasn't there yet, so guests were quoted last season's.` (5 min, stake)
- policy-unindexed · `drain`: `With last season's version gone and the new one not indexed yet, search found no ${doc} at all, and guests were sent to Morgan's desk.` (5 min, no stake)
- policy-unindexed · `agent` (old runtime): `The agent answered from what search returned: last season's ${doc}.` (5 min, stake)
- Remove the `rollout` lead at `:355` (it was standing in for `prompt`).

Concept notes:
- policy-change: "The current ${doc} is indexed but ranks ${rank}th of 20, and only the top 5 reach the agent. Fix the ranking: rank documents in effect today first. Telling Claude to prefer recent documents can't surface one it never sees."
- policy-unindexed: "The new ${doc} came in after last night's index run, so search couldn't return it. Run the index again (and index on every change) before the agent answers. Ranking only orders what's already indexed."

### Day plan changes

- `unlockOrder`: `[["fixed-willcall", "varied-willcall", "timeout", "found-none"], ["restart", "long-session"], ["release", "policy-change", "policy-unindexed"]]`, so each pair is met together. `size`: 5 on day one (one of each plus the easy win), 6 after.
- `copy.unlock`:
  - `restart`: "New today: a deploy in the middle of a refund, and a season holder here all afternoon."
  - `release`: "New today: new instructions going live, and two policies that changed this morning."
- `copy.first` (Morgan, 33 words): "Last event day our guest agent told 31 guests there was no parking, refunded someone twice, and a prompt change doubled the guests sent to my desk. Today you decide what it does."
- Briefing (`guide.hand.talk`), three pages, all Morgan:

  | Page | Line | Button |
  |---|---|---|
  | 1 | "Last event day our guest agent told 31 guests there was no parking, refunded someone twice, and a prompt change doubled the guests sent to my desk." | "What's behind it?" |
  | 2 | "Each part of the engine does one job for the agent: looking things up, taking payments, running pickups, remembering, shipping new instructions, searching our documents." (25 words; no invented part names; the camera names each part when its first item arrives) | "And my part?" |
  | 3 | "Things reach the engine through the day. For each one, you decide what happens. Good means every answer is true and every refund runs once." | "Start the engine" |
- Pinned "Your job" (`guide.hand.goal`): "Decide what the agent does with each thing that reaches the engine, so no guest is told something false or charged twice." Steps:
  1. "Read what's about to happen."
  2. "Look at the evidence; more is under More details."
  3. "Answer the question. The engine shows what happened."
  4. "Stuck? Two hints: where to look, then the rule."

---

## 5. Stage 2 design (`TalkPlan`, one setting per page)

Keep the stored shape `Settings = Record<Concept, Route>` (`arena-engine.ts:51`), with **one added key**, `policy-unindexed`. Each page edits one or two fields of that record.

`parseSettings` today returns `null` if any kind is missing (`arena-engine.ts:68-71`). Change it to fill a missing `policy-unindexed` from `startingSettings()`, so saved stage-2 settings still load. It must also accept the three new routes, which follows from reading `routes`.

The page opens on the old runtime (`startingSettings`, every field `agent`), marked with `today` / "The old runtime". The person is Priyanka. Words: `{ run: "Run a normal event on these settings", rerun: "Run the event again", next: "Go to event day", skip: "Show the whole event", today: "The old runtime", room: "In the engine room", change: "Change the settings" }`. `onView` turns the camera to the page's part (`focus`).

| # | Page `name` (plain) | Real term (`skill.name` line) | `room` | Speaker line | Question | Fields (Choices) → route | Example (`sample`) |
|---|---|---|---|---|---|---|---|
| 1 | Worker replies | Subagent output that carries a status and an error | the lookup splitter | "Each guest question fans out to three workers. Whatever a worker hands back is all the agent knows." | What should a worker's reply carry? | **When a worker runs out of time** (timeout): "An empty list, as now" → `agent` · "Status “failed”, with the error" → `status` · "Nothing yet: ask the worker again until it answers" → `again`. **When a search finishes and finds nothing** (found-none): "Status “finished”, with the empty result" → `agent` · "Treat it as failed, to be safe" → `status` · "Ask the worker again until something turns up" → `again` | none (met on day one) |
| 2 | Picking up after a restart | Session persistence, checkpoints, idempotency keys | the payment journal | "Deploys restart the agent a few times a day. Some sessions are in the middle of a payment when it happens." | How should a session pick up after a restart? | (restart) "From its first message, chat sent again, as now" → `agent` · "From its saved steps; every payment carries a key" → `journal` · "From its first message, after asking Claude what it did" → `prompt` | `itemFor("restart", 0)` boxed with 4.2's evidence |
| 3 | Will-call pickups | Workflow or agent, chosen from production traces | the pickups diverter | "Five hundred pickups today. The traces split them: 92% take the same four steps, 8% don't." | How should will-call pickups run? | **One choice, setting both fields** (fixed, varied): "The agent for every pickup, as now" → (`agent`, `agent`) · "The four-step script for every pickup" → (`workflow`, `workflow`) · "Script for the usual four steps, handing anything that doesn't fit to the agent" → (`workflow`, `agent`) · "The agent for every pickup, told to stick to the four steps" → (`prompt`, `prompt`) | none |
| 4 | When a conversation fills up | Context policy: context editing and the memory tool | the conversation tank and memory flask | "Season holders talk to the agent all afternoon and come back next game. By hour three, most of what it carries is old seat maps." | What should happen when a conversation nears the limit? | (long-session) "Trim the oldest turns, as now" → `agent` · "Clear old lookups; keep the rest in the chat" → `clear` · "Clear old lookups; save what must last to memory" → `drain` | `itemFor("long-session", 0)` |
| 5 | Releasing new instructions | Prompt versioning, progressive rollout, rollback by flag | the rollout valve | "The new instructions, v13, ship today. v12 passed the same tests, then doubled the transfers to Morgan's desk." | How should new instructions go live? | (release) "Into the live prompt for everyone, as now" → `agent` · "To everyone, watched, rolled back if transfers rise" → `status` · "To 5% first, gated on transfers, with an off switch" → `rollout` | `itemFor("release", 0)` |
| 6 | Policy answers | Diagnosing retrieval by stage: indexing and ranking | the document search | "Policies change on event days. The agent reads only the top 5 of 20 search results." | What should happen when a policy changes? | **When a changed policy ranks below the top 5** (policy-change): "Search as now" → `agent` · "Rank documents in effect today first" → `rank` · "Run the index again" → `again`. **When a changed policy isn't in the index yet** (policy-unindexed): "Search as now" → `agent` · "Run the index again before answering" → `again` · "Rank documents in effect today first" → `rank` | `itemFor("policy-unindexed", 0)` |

Page 3: a stored pair that matches none of the four options (possible from old saves, e.g. `agent`/`workflow`) shows no option picked, plus a line "Your earlier setting doesn't match these. Pick one." The hand-off option is the realistic production design and the shape 1.3 items use ("evolve a running system between workflow and agentic patterns", guide line 87). The traces tell the script what "the usual four steps" are, and anything that leaves them is handed to the agent.

Page `hints` (one each, pointing back to the day by hand):
1. "Think of the two workers that sent back nothing. What in their own logs told you which was which, and does the agent get to see that?"
2. "Who knows for certain whether a refund went through: Claude reading the conversation, or the payment system?"
3. "Which pickups did a fixed script handle without stopping, and which needed the agent to look around? Do you know which is which before a guest arrives?"
4. "What is filling the conversation, and what has to last until the holder's next game?"
5. "The tests passed v12. What could only live traffic have shown, and how fast could you undo it?"
6. "Is the new policy missing from the index, or there but ranked below 5? Each needs a different fix."

Pages 1 and 6 use `custom` with `<Fields>` and two `<Choices>` each (as night-watch's door and safe pages do). Page 3 uses `options` whose `picked` is derived from the two fields. The others use `options` with `picked`/`today`. No page is a board, and nothing needs to stay a multi-select board.

**Blame mapping** (`groupIssues` with `blame(step)`): `timeout`, `found-none` → page 1; `restart` → 2; `fixed-willcall`, `varied-willcall` → 3; `long-session` → 4; `release` → 5; `policy-change`, `policy-unindexed` → 6. `because` names the field and the learner's choice in the page's own words, e.g. `Your setting for “When a worker runs out of time”: “An empty list, as now”.` Page 3 names the single choice. The issue's `what` is the consequence text, which already uses the answers' words (section 4).

Run line (`run.lines`): `dayLines(steps, limits, "Morgan's desk", "guests let down")`, plus `${doubled} refunds paid twice` when non-zero (from `gaugesOf`).
- `say` while running: "The engine runs on your settings. Watch the gauges."
- Finished, all right: "Every arrival went the right way. Event day is when it counts: four hours, 500 pickups, a deploy, v13 and two policy changes."
- Finished with misses: `A normal event: ${right} of ${total} went the right way. Each miss below names the setting that sent it.`

Normal event (`normal()`): add `["policy-unindexed", 0, "15:40"]`, so it holds one of every kind (10 arrivals). Worked out by hand: old settings 2 of 10 right, 5 harms, 48 min, $2.80; sound settings 10 of 10, 8 min, $1.04.

---

## 6. Stage 3 design (`TalkDay`)

- `big()`: replace `["policy-change", 1, "14:50"]` with `["policy-unindexed", 0, "14:50"]` (27 arrivals). Sound settings: 27 of 27, 17 minutes, $3.21 of $3.40. Old runtime unchanged: 20 of 27 wrong, 144 minutes, $7.56.
- `before.note` / Morgan (`day.brief` rewrite, 43 words): "Doors at noon, four hours: 500 will-call pickups, a season holder here all afternoon, a deploy at 14:02, new instructions v13 and two policy changes. Nobody's at the controls today. The engine runs on your settings, beside the old runtime."
- `before.goals`: `goalLabels(pack)`, with the first relabelled "Every arrival went the right way". `before.plan`: the six pages with the chosen labels (pages 1 and 6 show both fields; page 3 shows its one choice).
- **Guess** ("Before the doors open: which limit will your engine come closest to?"): `limitGuesses(limits, "Morgan's desk")` → "Morgan's desk · 30 minutes of follow-up for the day" and "The budget · $3.40 for the day".
  - With sound settings the budget comes closest ($3.21 of $3.40, 94%; staff 17 of 30, 57%). That surprises most people and teaches that the agent's own work drives the cost.
  - The `closestLimit` text stands. For the budget case, append: "Most of it is the agent doing the work only it can do: the pickups that vary and the honest “full” answers."
  - With `prompt` priced at 24¢, a learner who picked "told to stick to the four steps" on page 3 blows the budget, which is what the consequences say.
- **Run line** (`running`): `Hour ${hour} of 4 · ${shown} of ${total} arrivals` plus `dayLines(...)`. `latest`: `${clock} · ${source}: ${short result}` (the first sentence of the consequence).
- **Headline against the old system** (computed from the two results and `gaugesOf`):
  - passed, and the old runtime harmed: `The old runtime told ${misled} guests there was nothing when there was and paid ${doubled} refunds twice. Your engine did neither.` (61 guests, 3 refunds)
  - otherwise: `Your engine let guests down ${result.stake} times; the old runtime, ${old.stake}.`
- **Old line**: `The old runtime on the same day: ${old.served - old.correct} of ${old.served} arrivals wrong, the will-call bill at ×${oldBill}, and ${old.staffMinutes} minutes at Morgan's desk.` (20 of 27, ×4.3, 144 minutes)
- **Ending**:
  - passed (Morgan, 23 words): "Every lookup told the truth, every refund ran once, and v13 never reached everyone at once. Keep these settings."
  - missed (Priyanka): "Some arrivals went the wrong way. Each one below names the setting that sent it."
  - `onPlan(setting)` opens stage 2 on that page.
- `names` for issues: page id → page name from section 5.
- `day.held` / `day.missed`: replace "valve" with "setting"; `held` says "the new policies answered".

---

## 7. Exam bridge

### Audit of `proofQuestions` (`packs/arena-engine.ts:364-497`)

11 items, all single-answer, 4 options each. Stem median **51** words (range 40–72). Mean option length **13.9** words. The correct option is strictly the longest in **9 of 11** and tied for longest in 1 more (q-bag). Target (CCDV-P v1.0 samples, `research/exam-realism.md`): stem median 77 words, options about 20.5 words, correct option never systematically the longest. `proofPerDay` is unset (defaults to 2).

| id | Obj | Stem | Options (a/b/c/d) | Key | Key longest? | Correct per docs? | Rewrite note |
|---|---|---|---|---|---|---|---|
| q-timeout | 1.1 | 58 | 11/21/16/8 | b | yes | yes (#1, #2, #3) | full rewrite below |
| q-empty | 1.1 | 51 | 14/9/12/24 | d | yes | yes; option c (infer failure from timing) is the misconception the worker pair now trains against | stem to ~75 with the sold-out-night data; cut d to ~18; lengthen b ("retry empty results with backoff until a space appears") to ~18 |
| q-voucher | 1.2 | 72 | 19/21/20/23 | c | no (d) | **stem wrong (#27)**; key right | rewrite the stem below; trim d to 20 |
| q-refund | 1.2 | 48 | 11/20/12/11 | b | yes | yes; stem says "replayed from its first message": reword per #4 | stem to ~75 ("the team's runtime restarts a session by re-sending its first message"; add the platform rule and that the payment API accepts a key); replace c with "lock the session in the database during deploys" (~18) |
| q-willcall | 1.3 | 50 | 12/10/17/8 | c | yes | yes (#8) | stem to ~75 (500 traces, cost per run, latency at the window); make d "keep the agent but route will-call to a smaller model with a four-step system prompt" (~18) |
| q-varied | 1.3 | 53 | 17/14/12/12 | a | yes | yes | make the key the hand-off ("keep the four-step workflow and hand any pickup that leaves it to the agent"), matching page 3; lengthen b, c, d to ~16 with their reasons in the option |
| q-window | 1.4 | 53 | 4/15/11/10 | b | yes | yes; stem "the harness drops" → "the team's harness trims" (#10) | option a is 4 words; make it ~16 ("Raise max_tokens so the agent has room to restate her preferences in every reply") |
| q-tools | 1.4 | 40 | 10/19/11/6 | b | yes | yes (#17, #29) | add a concrete stem (~70: support agent, 60% stale search results, a 2-hour thread, account facts needed next week); one distractor maps the next-week facts to context editing (the clear-only misconception); even the options to ~18 |
| q-release | 2.3 | 49 | 13/9/13/21 | d | yes | yes (guide 2.3; #19) | stem to ~75 (rule: reversible in under a minute; traffic numbers); shorten d to ~18; one distractor is "ship to all with a transfer alarm and a redeploy-based rollback" (detect after the fact) |
| q-bag | 2.4 | 42 | 12/5/12/4 | c | tied | yes (#21, #22) | b "Switch to a larger model" and d "Re-index every policy document" are 4–5 words; bring all to ~16. Keep d as a distractor: the stem says "indexed". |
| q-fares | 2.4 | 70 | 25/22/20/17 | a | yes | yes (#23); c's rationale questionable (#24) | trim a to ~19; reword c's rationale |

### Rewrite example (q-timeout): the shape to copy

Stem (76 words): "An arena's guest agent fans each question out to seat, parking and accessibility subagents in parallel, each with a 10-second timeout. When a subagent times out, the team's harness passes the orchestrator an empty list, the same value a finished search with no matches returns. During last week's event the parking subagent timed out under load, and 31 guests were told no parking was available while Lot C had 140 open spaces. Which change best prevents a repeat?"

| Key | Option | Words |
|---|---|---|
| a | Retry each timed-out subagent until it answers, and hold the orchestrator's reply until all three subagents have returned results. | 19 |
| b (correct) | Return a status and error field with every subagent result, and have the orchestrator tell guests when a lookup failed. | 20 |
| c | Merge the three subagents into one agent that holds all seat, parking and accessibility tools, so there is no handoff left to fail. | 23 |
| d | Raise the parking subagent's timeout to 60 seconds and add a system-prompt rule telling the orchestrator never to report zero availability. | 22 |

Keep today's rationales, adding to d: "A prompt rule can't tell the orchestrator which empty list was a failure." Add to a: "Retries need a limit; holding every reply until all three answer makes guests wait on the slowest worker."

### q-voucher stem, corrected (74 words)

"An airline's rebooking agent runs up to 40 minutes per flight disruption. After a container restart, the team's restart script re-sent each interrupted session's first message, and 5 passengers received duplicate meal vouchers through the issue_voucher tool. Session transcripts were kept on the container's local disk, so 3 other sessions could not be recovered at all. Which change lets the agent survive the next restart without repeating side effects?" Options and key unchanged (c), with c's rationale reading "turns a repeated voucher call into a no-op".

### Plan

- Every stem 65–85 words, citing observed evidence (a number, a log line, a rule), with low identifier density (CCDV-P samples: 0.6 named terms per 100 words).
- Options 15–24 words. Within an item, the spread is no more than 6 words. The correct option is the longest in at most 3 of the items (check with a script before committing).
- Distractors come from the exam families: a prompt rule in place of enforcement (D1), more retries or a longer timeout, a bigger or smaller model (D6), "log it" / detect after the fact (D7), re-running the step that already passed. **At least one item keys a bounded retry or re-run as correct** (the new q-index below), so the bridge doesn't teach "retrying is always wrong".
- Fix the wording faults: #4 in q-refund, #10 in q-window, #27 in q-voucher, and q-fares c's rationale (#24).
- Add four items, so `proofQuestions` grows to 15:
  1. **q-index (2.4, new kind).** "A venue's agent quoted last season's camera policy. The new policy was published at 09:00; the search index rebuilds nightly at 02:00; the retrieval log shows no chunk from the new document among 20 results, while last season's ranks 2nd." Key: re-run indexing for the changed document now, and trigger indexing on every publish. Distractors: add a recency signal to reranking (ranking can't order what isn't indexed); tell the model to prefer the newest policy (D1); raise top-k to 20 (the document still isn't there).
  2. **q-cache (1.4).** Mid-session, the team must add an instruction ("quote prices with fees included") to a long-running agent whose tools and system prompt are cached. Key: add the instruction as a later message, leaving the cached tools and system prompt unchanged. Distractors, from the prompt-caching table (#30): edit the system prompt (invalidates system and messages); add a tool whose description carries the instruction (a tool-definition change invalidates all three levels); switch `tool_choice` to force a pricing tool (invalidates system and messages).
  3. **q-approval (1.1, framed as orchestration, not a guardrail).** "Refunds over $100 need a staff decision. Where does that step sit in the orchestration?" Key: the orchestrator pauses the refund worker's task, routes the request to staff with the order context, and resumes the worker only on their answer. Distractors: the refund worker asks the guest to confirm; the orchestrator issues the refund and flags it for review afterwards (D7); each worker holds its own copy of the approval list and decides.
  4. **q-migrate (1.2).** After a model version change, in-flight sessions must continue. Anchor key on the sessions page (#31): carry each session's saved state (order, step reached, keyed actions taken) into a fresh session on the new model, rather than replaying old transcripts. **Mark the model-version specifics unverified** in the rationale's source note. Distractors: resume the stored transcripts unchanged on the new model; hold all sessions until the event ends; re-send each session's first message to the new model.
- `proofPerDay: 3` (as the cutting table does, `archive-index.ts:424`). With 15 items at 3 a day, a learner sees all of them across five days.
- CCDV-P has multiple-response items ("Select TWO"). `ProofQuestion` is single-answer only, so there are none here. Note it as a kit gap, not a desk task.

---

## 8. Implementation notes

### Files to touch

- **`lib/missions/packs/arena-engine.ts`**
  - `Concept` += `"policy-unindexed"`; `concepts`, `rules.kinds` (label "A changed policy isn't indexed yet", detail "added after the last index run"), objective `2.4`, `rightRoute` → `again`, `conceptNotes`, `itemFor` case and `unindexed` seeds (section 4.6).
  - `Route` += `"again" | "prompt" | "clear"`. Add to `routes`:
    - `{ id: "again", label: "Run the step again", hint: "Re-run the lookup or the index before going on" }`
    - `{ id: "prompt", label: "Add a line to Claude's instructions", hint: "Tell Claude in its prompt what to do" }`
    - `{ id: "clear", label: "Clear old tool results only", hint: "Make room without saving anything" }`
  - `EngineItem` += `variant: number` (set from `pick` in `itemFor`).
  - `timeouts[].reply` and `empties[].reply` → the same-shape drafts (4.1); add `found` to `empties` for the log line.
  - `itemFor`: card lines say "our harness"/"our app" (#3, #10); long-session adds "Season holder: back Saturday"; release says "offline tests"; policy-change adds "In the search index: yes, since the 08:00 run".
  - `platformRules.text`: "…Season holders' preferences must carry over to their next game."
  - `consequence`: every new and reworded text in section 4. Delete `:291` and `:303` (#13, #14). Remove the `:355` lead.
  - `conceptNotes`: corrected wording for timeout, restart, long-session, policy-change and policy-unindexed (section 4).
  - `people.why`: section 4's mapping.
  - `content.unlockOrder`, `copy.first`, `copy.unlock`, `guide.hand`, `guide.setup` (six pages), `guide.bigDay`, `day.brief`, `day.held`, `day.missed`: the copy in sections 4–6.
  - `day.routeCents` += `again: 3, prompt: 24, clear: 1`; `day.routeMinutes` += `again: 1`.
  - `normal()` += the policy-unindexed arrival; in `big()`, swap the 14:50 arrival (sections 5–6).
  - `proofQuestions`: section 7; `content.proofPerDay = 3`.
- **`lib/missions/arena-engine.ts`**
  - `valves` stays for the old panel. `parseSettings` accepts every `routes` id and fills a missing `policy-unindexed` from `startingSettings()`.
  - Export `settingPages` (six pages, their fields as `{ kinds, label, options: { routes: Partial<Settings>, label }[] }`) so the desk and `scripts/check-engine.cjs` share one source. Page 3's options set two kinds at once.
  - `gaugesOf`:

    | Kind | Route | Gauge |
    |---|---|---|
    | timeout, found-none | `again` | WAIT with harm |
    | restart | `prompt` | doubled |
    | varied-willcall | `prompt` | stuck |
    | fixed-willcall, varied-willcall | `prompt` | agent tank cost |
    | long-session | `clear` | Saturday lost (flask dark) |
    | release | `status` | transfers up on bad, REDEPLOY sign |
    | policy-change | `again` | old version |
    | policy-change | `drain` | NO ANSWER |
    | policy-unindexed | `again` | current; INDEXED lamp lit |
    | policy-unindexed | `rank`, `agent` | old version |
    | policy-unindexed | `drain` | NO ANSWER |
  - Export `partPoint(part)` and `partName(part)` (or put them in the room file and import from there, as `watchPoint` is).
- **`components/engine-desk.tsx`**:
  - Add the `talkLayout()` branch (as `night-watch-desk.tsx:80-92`) with `data-dock="talk"`.
  - `TalkHand` plus a desk-local `engineStory` (`sayOf`, `evidenceOf`, `questionOf`, `answersOf`, `hints`, `rules`, `practise`).
  - `TalkPlan` stage: `settingPages` → `PlanSetting[]`; `custom` for pages 1 and 6; derived `picked` for page 3; `sample` from `evidenceOf(itemFor(kind, 0))` for pages 2, 4, 5 and 6.
  - `TalkDay` stage (section 6).
  - `skillKit(anyPack, skillCopy, currentGuide)`, with no `december`.
  - Keep the old panel under `?work=panel`.
- **`lib/scene/engine-room.ts`**:
  - Accept `residents`; script Morgan, Priyanka and the queue with `Routine` (section 3).
  - Return `focus`, `zoom: 1.6` and `drivesResidents: true`.
  - `EngineScene` += `current?: Part`, `latest.worker?: Worker`, `indexed?: boolean`, `saturday?: "kept" | "lost"`.
  - Add the INDEXED lamp, the SATURDAY tag and the REDEPLOY sign.
  - Fix the splitter lamp; draw or drop `day`; export `partPoint`.
- **`lib/scene/mission-rooms.ts:109`**: replace `keyed<EngineScene>("engine", buildEngineRoom)` with a builder that passes `residents` through and forwards `focus`, `zoom` and `drivesResidents` (read `state?.engine`).
- **`scripts/check-engine.cjs`**: drop "every route a valve", and assert:
  - The sound settings still hold event day, with spend ≤ $3.40 and staff ≤ 30.
  - The old runtime still fails it.
  - Every single change on any page fails event day.
  - Every page's options include the right route for its kinds (page 3: the hand-off option sets both).
  - `again` is the right route on at least one kind and wrong on at least one.
  - No stage-1 answer set's right answer is the strictly longest label on more than one seed per kind.
  - No stage-1 answer set has exactly one two-part answer (count a "; " or ", and"/" and " joining two verb phrases, or tag answers `parts: 2` in `answersOf`).
  - The two members of each pair (timeout/found-none, fixed/varied, policy-change/policy-unindexed) have the same speaker, box label, question and answer labels; their drafts and lines differ only in the one discriminating fact (worker log; trace headline and share; index fact and headline).
  - `routeCents.prompt >= routeCents.agent`. On fixed-willcall, no wrong route costs less than the right one.
  - The work-screen word count stays ≤ 110 for every seed of every kind.
- **Glossary** (`lib/glossary/claude.ts`): add "effective date", "progressive rollout", "context window" and "search index" (missing today). "idempotency", "checkpoint", "subagent" and "rerank" already exist.

### Shared kit

Nothing new is required. These cover it:
- `TalkHand` (`custom`, `inRoom`, `hints`, `rightRule`, `missNote`, `readings`, `watch`)
- `RoomChoices` (`flag`, choices with and without `place`)
- `TalkPlan` (`custom`, `sample`, `today`, `onView`, `words`)
- `TalkDay`, `groupIssues`, `dayLines`, `limitGuesses`, `closestLimit`

Keep everything else desk-local. The one kit gap noted (multiple-response proof questions) is out of scope.

### Risks

- **Budget is tight.** Sound settings spend $3.21 of $3.40, and any extra cost on a right route breaks event day. `again` is now a right route on one event-day arrival (3¢). Re-run `check-engine` after the swap in `big()`.
- **The new kind changes `Settings`.** Old saves lack `policy-unindexed`. If `parseSettings` isn't changed to fill it, the learner's saved stage-2 settings are silently discarded.
- **Hidden `good` on releases.** A wrong answer on a good release does no harm. Keep its result honest ("It held, but nothing could have switched it back in under a minute"), so the learner isn't taught that editing in place is fine. The same goes for `status` on a good release.
- **Giving the answer away through the room.** Do not label answer places except on the will-call pair. The flag marks where the item arrives, which is the same for all three answers. On the policy pair, the INDEXED lamp must stay neutral until the answer (show it only in the result), or it duplicates the fact.
- **Internal route reuse.** `status` on release and `drain` on the policy pair carry per-kind labels. The old `?work=panel` still shows the generic valve names; that is acceptable for a legacy panel.
- **Storage.** Saved hand days with only the old seven routes are unaffected.
- **Camera on phones.** The splitter (x −1.5) and the feed (x 4.7) are 6 m apart. Check at 375×812 that the focused part is not under the box.
- **The briefing still mentions valves.** Search the pack for "valve" and replace user-facing uses with "what happens" or the part's plain name. Keep "rollout valve" only as a room name.

### Word-count targets

| Screen | Target | Estimate of this copy |
|---|---|---|
| Stage 1 work screen (speaker, box, question, three answers, hint button) | ≤ 110 | 80–100 (timeout 86 with the accessibility seed; will-call 78; long-session 98 with "Aiyana Brooks"; restart 92 with S-102; policy 88) |
| Stage 1 result screen (choice, consequence, rule or miss note, Continue) | ≤ 70 | 45–68 |
| Briefing page | ≤ 45 each | 25–33 |
| Stage 2 page (line, question, options, hint button) | ≤ 120 | 70–112 (pages 1 and 6 are the longest, with two fields each) |
| Stage 2 run result with issues | ≤ 120 | 60–110 |
| Stage 3 before (brief, guess, goals, plan) | ≤ 110 | about 107 |
| Stage 3 running | ≤ 40 | about 25 |
| Stage 3 ending (headline, old line, guess, goals, ending line) | ≤ 100 | about 90 |

No screen scrolls at 1440×900.

### Rejected critique

- **"Assert that spend on a wrong will-call setting is never below the right one."** Rejected in its general form. On varied-willcall the right route is the agent (24¢) and the wrong fixed script is cheaper (4¢). That is the lesson: the cheap path fails these pickups. The kept assertions are narrower: `prompt ≥ agent` everywhere, and on fixed-willcall no wrong route is cheaper than the right one.
- **"Make `prompt` right on some variant too"** (implied by the "neither is ever right" blocker). Partly rejected. `again` now has a right case. For `prompt`, none of this mission's six objectives has an honest scenario where an instruction alone fixes a structural fault, and inventing one would teach a false 1.x lesson. Instead `prompt` appears on only 2 of 7 answer sets, worded differently each time, and throwing it out still leaves two plausible answers. Long-session and the policy pair no longer offer it.
- **The critic's wording for the restart `prompt` consequence** ("Our runtime told Claude the refund call's result was unknown…"). Adopted in substance (#28) but with a different mechanism. In v2 that answer starts from the first message, so there is no open refund call to answer, and Claude, asked, can only say no. The critic's point about the runtime answering an open call went into the right answer's consequence and the concept note.
- **Two-part distractor for restart** ("From its first message, after checking the payment log by hand"). Not used as written: it would need a fourth route, and a staff check by hand is not wrong in a way the room can show. Instead all three restart answers have two parts and equal length.

---

## 9. As built (2026-12-06)

### Deviations from this brief, and why

- **No new route ids.** The kit allows at most eight routes. `prompt` is the internal `rollout` route on restart ("after asking Claude…") and the will-call pair ("told to follow the four steps"; it costs 24¢, the agent's price). `clear` is the internal `status` route on long-session. Every label is worded per kind, so the learner never sees the internal name. Old saves keep loading because no route id changed.
- **Counter seeds added** (none in the brief): restart `nokey` (a gift-card system that can't take a key → check its log, `again`), long-session `once` (a first-time guest with no account → clear only, `status`) and release `switchback` (already live for everyone → everyone back by the flag, `again`). `rules.kindOf` maps each to the kind whose setting decides it (`again` → policy-unindexed, `status` → timeout). They play by hand only, from a kind's second day, with probability 0.4.
- **Four speaker voices per kind** (a report, two proposals that are each right on about half the seeds, and why it matters), so following the proposal is no cue (47% right overall).
- **Worker-pair answers** name the place in the draft on even seeds and in the "check failed" answer on odd seeds, so words shared with the situation pick the key on at most 50% of a kind's seeds.
- **Accessibility timeout seed** moved to Sections 114 and 116, so it cannot contradict found-none's Section 112 on the same day. The index runs at 02:00 and 08:00; unindexed policies were added at 09:30.
- **Exam items use new settings** (ferry, hotel, car rental, pharmacy, library, parcel lockers, bank, university IT, travel agency, grocery, theme park, rail, museum, ski resort, tax filing), not the arena. q-voucher became a car-rental roadside agent, and q-fares was reworded, so that neither shares a 12-word run with the mission's follow-up items in `lib/claude/developer-professional-missions.ts`.
- **q-cache correction.** Per the prompt-caching docs, changing `tool_choice` invalidates the cached messages only, not the system prompt. A tool-definition change invalidates all three levels.
- **No "as now" in labels.** Stage 2 marks the old runtime's setting with the kit's `today` ("The old runtime").
- **Stage 2 opens on the old runtime** on a replay (`start="old"`). A first visit opens with the old runtime's normal event: 2 of 10 right.

### Checked by `scripts/check-engine.cjs`

- Event day on the sound settings: 27/27, 17 min, $3.21.
- The old runtime: 20 wrong, 144 min, $7.56, 61 guests misled, 3 refunds paid twice, the will-call bill ×4.3.
- A normal event: 10/10, 8 min, $1.04 on the sound settings; 2/10, 5 harms, 48 min, $2.80 on the old runtime.
- Pickups: 460 + 40 = 500 (92% / 8%), and the agent costs ×6 the script.
- Surface cues (longest, shortest, slot, overlap) pick the key on at most 67% of a kind's seeds.
- The first screen is at most 104 words.
- Every single page change fails event day.
- Keys spread a 3, b 4, c 4, d 4; the key is strictly the longest option in 3 of 15 items.

### Browser check (2026-12-06, 1440×900 and 375×812)

Fixed after playing all three stages:
- The will-call bill read ×0.2 after the script stranded varied pickups (a wrong move looked cheaper). Stuck pickups no longer move the bill.
- Miss notes repeated the result line almost word for word. Each now gives the reason and where to look.
- Watch lines were in capitals and named five parts. They are now one short plain sentence.
- Stage 2: page tabs wrapped to two rows and an opened example pushed the choices out of the box on pages 2, 4 and 5. Page names are shorter ("After a restart", "Long chats", "New instructions"), examples show only their telling fact, and the restart headline is shorter. The right option was the longest on pages 3 and 5; both are reworded.
- Runs (stage 2's normal event and the old runtime, event day) jumped the camera to each arrival's part every half second. `EngineScene.overview` holds the whole frame while a day plays itself.
- The old runtime's run listed six full consequences and scrolled. Each miss shows its first sentence or two (all runs).
- Event day's "before" screen scrolled and hid the guess. The settings list uses short forms (`pageShort`), and Morgan's brief is shorter.
- "1 guests let down", "honest “full” answers", a double colon in the 2.4 skill line, and "Tomorrow will tell us if it stuck" beside the next-stage button.

Still open: page 6 scrolls when both examples are opened (two stacked slips; kit layout). On a phone, stage 2 pages scroll inside the sheet and the "Workflow pipe" label can sit under the City/Progress buttons.

## 10. Revision after two cold critiques (2026-12-07)

- Debrief rows: route labels now describe each sound move (the certification dialog prints `pack.routes[].label` per kind). Wrong rows still show route-level wording; see Shared edits.
- The headline no longer echoes the key. Will-call shows three traces as data; a policy shows when today's version was saved against the index run (02:00/08:00); an umbrella counter is saved before the run but ranked low.
- Restart is always the journal: a payment re-sent with its key, or checked in its log where keys aren't checked (gift cards). Release is always the flag: a small share first, everyone back at once once it hurts. A shared right route per kind (check-missions) is kept; counters (nokey, switchback) are judged by the facts.
- Counters are guaranteed on the first two days after a kind unlocks and on a repeat; the normal event has one (a nokey top-up at 13:40).
- The result shows the part's reading and, on a miss, "Morgan's desk: N minutes of follow-up". The will-call tag prices the batch like the box (4¢/24¢, so 6×). The camera goes to 2.1 while reading a result on wide screens (1.6 on phones).
- Stage 2 opens on the old runtime with no "Your last choice" marks (a replay is decided from recall). Worker options say what the agent is handed (empty list / failed with its error / ask again), so "status ok or failed" no longer reads right on the found-none row while scoring wrong.
- Proof: 15 items in new settings, 2 choose-two, three "general" items (cache, approval, migrate) that only fill spare slots. q-fares became q-permit.
- check-engine: unique-word, odd-one-out, most-shared and least-like-the-box guessers per kind (≤70%), numeric thresholds (≤75%), the counter guarantee, and proofFor follow-ups.

## Shared edits

- `lib/claude/cases/developer-professional.ts`: the `venue-agent-runtime` station is now "Engine room" (was "Agent runtime console").
- `lib/claude/mission-experiences.ts`: a `venue-agent-runtime` override after `...developerProfessionalExperiences`. The arrival says "today's event schedule". Priyanka's reply points to this morning's two policy changes and the Retrieval log, not "bag policy included … Usage and release history". The source file isn't on this mission's edit list.
- Glossary: nothing added. "Context editing", "memory tool" and "progressive rollout" already exist in `lib/glossary/work/batch-f.ts`.
- Kit: no changes. The ~400 ms double-click guard (`EngineChoices` in `components/engine-desk.tsx`) and the reading held over a part while a result is read (`RoomTag`) are desk-local.
- `lib/scene/mission-rooms.ts`: unchanged. `keyed()` already forwards residents, focus, zoom and `drivesResidents`.
- Proposed, not made (2026-12-07):
  - `components/certification-dialog.tsx` (BuildingRules): a per-kind label hook such as `rules.describe(kind, route)`, so a wrong row reads "Timed out: you said none" rather than a route label.
  - `components/missions/exam-skills.*`: the recap skill row needs a min-width or wrap (`recapRow` is nowrap; long names crowd on narrow sheets), and the hint count wording.
  - `lib/claude/developer-professional-missions.ts` lines 34 and 93 say the Agent SDK resumed "by replaying their whole conversation". The re-sending was this team's own runtime. Proposed: "the team's own runtime re-sent the first message".
  - Kit: "1 of 3 done" progress wording, `RoomChoices` touch targets under 44 px on phones, the day's exam questions spread across the day's skills, and `RoomTag` clamping to the viewport (on a phone a long tag over a left-hand part is cut at the screen's edge).

