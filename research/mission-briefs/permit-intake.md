# Conversion brief: permit-intake ("Wire the permit intake agent")

Mission id `permit-agent`, track developer-foundations (CCDV-F), shape `tubes`. Desk `components/tubes-desk.tsx`, pack `lib/missions/packs/permit-intake.ts`, logic `lib/missions/permit-tubes.ts` (checked by `scripts/check-tubes.cjs`), room `lib/scene/tubes-room.ts` (registered as `tubes` in `lib/scene/mission-rooms.ts:105`). The room kind is `courthouse`: residents stand at (-3.20, 0.13) and (1.64, 0.09) (`lib/scene/mission-interior.ts:271`). `residents[0]` is Darius Wells and `residents[1]` is Imani Cole, in the order of the interviews in `lib/claude/mission-experiences.ts:141`. The tube desk is at x 3.55, z -1.25. The offices are on the back wall at z -4.83. The FILES cabinet is at (5.6, -1.15).

Prepared 2026-11-29 from a read of the files above, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/exam-realism.md` and `research/cutting-table-evaluation.md`. Nothing here was checked in the browser.

The stage 2 and stage 3 numbers come from running the pack's own logic (`playPlan` on `normalMorning()` and `permitDay()`) for the sound plan, the old plan and every single-setting change, by the transpile approach in `scripts/check-tubes.cjs`. The critic re-ran `node scripts/check-tubes.cjs` and confirmed them: the sound procedure holds permit day at 18/24 min and 125/150¢, the old counter gives 16 wrong replies and 3 borrowed files, and all 9 single changes fail. Word counts of exam items were measured with a script. Screen word counts are estimates from the copy.

**Revision 2 (2026-11-29), after review.** This revision changes the following. Each change is marked "(rev 2)" where it lands. Critique points I reject in full or in part are listed in §9.

- **The join is now a real decision.** The old counter pre-racks the capsules in landing order. Slots carry their asking number, and capsules carry their landing number. Leaving the rack alone is tempting and wrong (§4a).
- **Waiting now pays off.** In stage 1 the late fee capsule lands with a real estimate at 8 s. Every "early" answer means one plain thing, and the concept note says that answering a slow call now, marked failed, is also valid (§4a).
- **Ack items show the rule.** The visible fact is the requirement. Briefing and Your job state it. Refused calls get one consistent `is_error` sentence (§4b).
- **Resume uses the Messages API.** It is framed as the app's own store. The Agent SDK's `continue` and `resume` appear only as "the same mistake in the SDK", and `q-resume` is now a separate SDK-built tool (§4c, §7).
- **Stage 2 options are rebalanced.** The right option is never the longest on any page (§5).
- **Exam items and labels are corrected.** `q-early` c, the batch item (now a `custom_id` join), and the labels on quoted guide wording (§1, §2, §7).

---

## 1. Value verdict: **strong** (the premise is right; the conversion is mostly words, plus one change of framing)

### What it trains

The December objective names below are the names in `lib/claude/december-blueprints.ts:31-38`. The quoted sentences in the last column are **the repo's own lesson takeaways** (`lib/claude/lessons/developer-foundations.ts`), not wording from the official guide (rev 2).

| Pack code (guide v1.1) | v1.1 objective name | Proposed v1.1 code | December 7 code | December objective name | Repo lesson copy it matches (not guide text) | Kinds |
|---|---|---|---|---|---|---|
| 1.2 | Build agents with Claude | **2.3** Handle Claude API mechanics | **2.1** | Apply Messages API mechanics | "you answer with `tool_result` blocks that reference each `tool_use_id`" (`:347`) | timeout, split, early |
| 1.1 | Choose an agent architecture | **1.2** Build agents with Claude | **1.2** | Construct agents and hooks | "Anything that must happen every time belongs in code the harness runs" (`:113`) | ack-clear, ack-refused, ack-unanswered |
| 2.1 | Translate requirements | 2.1 (unchanged) | **2.2** | Evaluate application and surface boundaries | n/a | ack-fee-out |
| 2.5 | Design a Claude application | 2.5 (unchanged) | **2.2** | Evaluate application and surface boundaries | "choose the session model that matches who must hold the history" (`:413`); the 2.2 table row "Messages API · You: the API is stateless · Resend the full `messages` history" (`:455`) | resume |

**Why retag.** Under v1.1 the pack puts the tool-result mechanics under 1.2 and the deterministic gate under 1.1 ("Choose an agent architecture"). The proposed codes fit better. Pairing results by `tool_use_id`, `is_error`, and the 400 for a missing result are API mechanics (v1.1 2.3). A gate enforced in the harness is building the agent (v1.1 1.2). The December crosswalk makes the same split.

**After the retag:**
- Set `objectives: ["1.2", "2.1", "2.3", "2.5"]` and change each `conceptNotes[*].objective` to match.
- `people.why` currently reads `["1.2", "2.1"].includes(...) ? imani : darius`. Change it to `["2.3", "2.1"]`, so Imani explains the capsules and the fee requirement and Darius explains the gate and the resume.
- Pass `SkillCopy.december = { "2.3": "2.1", "1.2": "1.2", "2.1": "2.2", "2.5": "2.2" }` from the desk's skill copy. Without it, `skillKit` shows v1.1 codes and drops the lesson links for this dated track (`components/missions/pack-skills.ts:25,34`).

**Secondary December objectives.** These go in concept notes and exam items only, because the crosswalk maps one code to one code:
- 8.1 Design tools and response contracts: the `is_error` and acknowledgment side.
- 2.4 Build resilient integrations: a 400 is fixed, not retried.
- 1.3 Diagnose agent patterns: the `stop_reason` loop.

**Placement mismatch to fix.** `lib/claude/curriculum/city-guide.ts:21` places `permit-agent` on `["1.1", "1.2", "1.3", "8.1"]`, which matches neither the pack nor this crosswalk. Align it to `["1.2", "2.1", "2.2", "8.1"]` for December.

**Weight.** These are among the most heavily weighted CCDV-F skills: December domain 2 is 20% and domain 1 is 17% (`december-blueprints.ts:31-32`). The December samples demand "precise API semantics" (`research/exam-realism.md` §2), and that is what the capsule kinds teach.

### What a learner can do after it that a practice question alone wouldn't give

- **They catch arrival order passing for the tag (rev 2).** The old counter racks capsules as they land, so slot 1 holds the first one back. The numbers line up, but the tags don't. A learner who trusts the rack watches the room dock the wrong answer, glow the cradle red, and Claude tell the applicant something untrue. A practice question states "they finish in the order B, C, A". Here the learner has to catch it in a rack that looks tidy.
- **They feel the difference between a "no" and a failure.** The empty capsule and the "not eligible" capsule both look like bad news. Only one gets the red tab. When the learner marks the "no" as failed, the room fires the same lookup again. The docs say this can happen ("Claude might then call the tool again").
- **They see waiting pay off, and when it doesn't (rev 2).** Sometimes the held fee capsule lands at 8 s with the estimate, and the applicant hears everything in one reply. Sometimes it lands empty at 30 s and goes up marked failed.
- **They get a gate that lets the right ones through.** `ack-clear` and `ack-fee-out` punish over-gating. Exam items test this through distractor D10, and most "be careful" training never punishes it.
- **Stage 2 is configure, run, fix.** Take one setting, `errors: any-no`. It passes every untrue-reply goal and still busts Darius's 24 minutes on permit day: it takes 30 minutes, because four refusals get re-asked. A single item cannot show that trade-off.

### What is weak or missing, and the proposed changes

1. **The lesson that a failure "sent plain reads like an answer" overclaims.**
   - Today the empty capsule carries the text "fee_estimate timed out after 30 s (city-fees did not respond)" (`permit-intake.ts:162-166, 173`). A result that says "timed out" in words is readable by Claude even without `is_error`.
   - The docs' own example of an empty `tool_result` (no content, no flag) sits among the normal result shapes [handle].
   - **Change:** a capsule from a call that timed out is **empty** (no content). The counter's clock supplies "no answer in 30 s", and only the right move writes that note on the red tab. "Sent plain" is then exactly an empty, unflagged result. What Claude then tells the applicant is the mission's model, not a documented behaviour (rev 2, §2).
2. **The gate is framed two ways at once.**
   - The pack says "leave `send_acknowledgment` out of Claude's tools" (`permit-intake.ts:81, 90, 565`).
   - The desk says "Claude wants to acknowledge … Does it get send_acknowledgment now, or does it stay on the spike?" (`tubes-desk.tsx:262-265`).
   - The room shows an envelope that Claude has already produced going onto a spike at the counter.
   - **Change:** make the room's model the lesson. Claude has called `send_acknowledgment`. Your code runs every tool [handle], so the counter runs it (outbox) or refuses it (spike) and sends back an `is_error` result with the reason.
   - **Rev 2: one sentence keeps `is_error` consistent.** `is_error` marks a call that didn't do its job. The eligibility lookup that said "not eligible" did its job. The refused `send_acknowledgment` never ran. The docs cover both cases: `is_error` is for when "the tool failed or the call was invalid", and a call you choose not to run "still" gets "a `tool_result` … with `is_error: true` and a brief explanation" [handle], [parallel].
   - Withholding the tool is also deterministic, and the lab (`lib/labs/claude/permit-agent.ts`) teaches it. Concept notes say both work and a prompt line does not, and neither ever appears as a distractor to the other.
   - Withholding has a documented cost that the pack never mentions. Changing `tools` invalidates the whole prompt cache [cache], and the docs' loop says to send "the same `tools` as the first request" [handle].
3. **The resume kind is on the wrong surface (rev 2).**
   - Every capsule kind has the counter's own code building Messages API requests, so the resume kind has to live there too. The Messages API "is stateless, which means that you always send the full conversational history" [messages]. The counter's app stores each application's messages under its file number and reloads them.
   - The bug is the app reloading "the conversation the console last had open" instead of the file's own. The authorization check before loading is the app's job (the docs say nothing on it, so it is marked unverified as doc fact).
   - The Agent SDK's `continue` (most recent session "in the current directory") and `resume` (a specific session ID, "Required when you have multiple sessions") appear only as "the same mistake in the Agent SDK", in the concept note and in a separate exam item about a separate SDK-built tool [sessions].
4. **Acknowledgment items are binary, and the rule must be visible (rev 2).**
   - The real decision is binary: the code runs the tool or refuses it. The difficulty is reading the evidence against the rule. A timeout is not a pass, and a missing fee doesn't matter.
   - Keep two answers, the same two on all four ack kinds, so the wording never tells them apart. Put each answer at its place in the room (OUTBOX, HOLD).
   - The requirement is now the visible fact ("Needs: address and eligibility passed"), and the briefing and Your job state it. Without it, holding for the fee looks like the careful choice, and the learner is guessing.
   - **Value per minute:** four of the eight kinds are ack items. Cap each ack kind at one per day (`maxPerShift`), so capsule kinds carry most of a day. Each ack result carries the code-against-prompt contrast (§4b).
5. **Stage 1 has about 230 words before the first action (estimated).** They are the guide card, the heading, the applicant's line, Claude's sentence, three tool calls, a 27-word prompt, three full capsule texts with ids, the rack and the procedure. The rack also shows five-character tags while the capsules show full ids. On "early" items the primary button is the wrong answer.
6. **The `stop_reason` loop (exam item `q-loop`) has no counterpart in the work.** That is acceptable for an exam-only item, because it is the same turn.
7. **The old counter's acknowledgment habit never shows on the day.** The old counter offers the acknowledgment on the first result. Chains stop at its first wrong move (the crossed rack), so its acknowledgments never run, yet the stage 3 comparison line claims them (`tubes-desk.tsx:459`). Drop that clause (§6).
8. **Day 1 opens on two ideas at once (rev 2).** Day 1 runs in `content.concepts` order (`lib/shifts/engine.ts:115-118`), so it opens on `split`: an empty capsule and a "no" together. Reorder so it opens on a single `timeout` (Malik, P-57), then Rosa's `split`.

---

## 2. Fact check

Sources (all fetched again 2026-11-29 for revision 2):
- [handle] https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
- [parallel] https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use
- [define] https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools
- [messages] https://platform.claude.com/docs/en/build-with-claude/working-with-messages
- [cache] https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- [errors] https://platform.claude.com/docs/en/api/errors
- [sessions] https://code.claude.com/docs/en/agent-sdk/sessions
- [hooks] https://code.claude.com/docs/en/hooks-guide
- [batch] https://platform.claude.com/docs/en/build-with-claude/batch-processing

| Claim | Where | Verdict | Source | Fix |
|---|---|---|---|---|
| A call that timed out "still gets a tool_result under its own tool_use_id, with is_error: true and the timeout message, so Claude can say it failed or try again" | `permit-intake.ts:65` | correct | [handle] "one `tool_result` block for each `tool_use` block … even if the tool failed"; "Claude can then call the tool again or tell the user what happened" | none |
| "Sent plain, it reads like an answer" | `permit-intake.ts:65`; `plain` consequence `:322` | misleading as built (the capsule text says "timed out") | [handle] lists an empty `tool_result` with no flag among its result examples | Make the capsule empty (§1.1). |
| The `plain` consequence: Claude tells the applicant the check was done (rev 2) | §4a | **unverified** (mission's model). The docs show the empty, unflagged shape as valid, but say nothing about what Claude then tells the user. | [handle] | The reworded text says only what went up ("nothing told Claude the lookup never ran"), then the story's outcome (§4a). |
| "every answer goes under its tag: landing order says nothing" | `:65` | correct | [parallel] "Match each result to its call with `tool_use_id`"; "The API doesn't prescribe an execution order" | none |
| "Only the call that didn't run gets is_error. 'Not eligible' is the lookup working … Mark it failed and Claude asks again" | `:70`, `flag-no` consequence `:323` | correct (design guidance); the retry is documented as possible, not certain | [handle] `is_error`: "Set to `true` if the tool failed or the call was invalid"; "Claude might then call the tool again … so limit how many retries your loop allows" | Notes say "Claude may call it again". The consequence may keep "called it again". |
| A refused `send_acknowledgment` goes back with `is_error` and the reason (rev 2) | §4b | correct | [handle] "the call was invalid"; [parallel] "If you choose not to run a particular call … still return a `tool_result` for it with `is_error: true` and a brief explanation" | The is_error sentence in §1.2 |
| "the next message needs all three tool_results, together. Send two and the API refuses it with a 400" | `:75`, `early` consequences `:351-353`, `:325` | correct | [parallel] "return one `tool_result` for each `tool_use` block, all together in the next user message"; [handle] "tool_use ids were found without tool_result blocks immediately after"; [errors] 400 = `invalid_request_error` | none |
| Answering a slow call now with a result marked failed ("still running") is valid (rev 2) | new, early concept note | correct. `content` is optional and may be any string, and a call you don't run still gets an `is_error` result. Only a call left with no `tool_result` is invalid. | [handle] "`content` (optional)"; [parallel] as above | Say so in the early concept note. Offer no answer that is this valid option, so "hold" stays the only right answer in the set. |
| A text line in the results message is not a result, and text before the `tool_result` blocks is a 400 (rev 2) | early "note" answer, `order` item | correct | [handle] "the `tool_result` blocks must come FIRST in the content array. Any text must come AFTER all tool results"; the docs' own ❌ example "Text before tool_result" "causes a 400 error" | Teach it on the note answer's result (§4a) |
| "the counter puts send_acknowledgment in Claude's tools" / "Leave send_acknowledgment out of Claude's tools … Claude can't send what it hasn't been given" | `:81, :90`; procedure paper `:565`; desk `:262-265` | correct but incomplete. Withholding is deterministic, but changing `tools` invalidates the whole cache, and the docs' loop sends "the same `tools`". | [cache] "Modifying tool definitions … invalidates the entire cache"; [handle] step 4 | Reframe to a check at execution (§1.2) |
| "A prompt line asking it to wait works most days, not every day" | `:90` | correct (guidance) | [hooks] "deterministic control: certain actions always happen rather than relying on the LLM to choose" | none |
| "In the exam's words: … like a PreToolUse hook" (old §4b resultNote) (rev 2) | brief | **unverified as exam wording**. It comes from the repo lesson (`developer-foundations.ts:113`), and PreToolUse is a Claude Code / Agent SDK hook, not part of a Messages API harness. | [hooks] | Replaced with API wording. PreToolUse appears only as an optional aside, "same idea in Claude Code" (§4b). |
| "Claude left to decide reads the silence as nothing wrong" | `:96`; logic comment `permit-tubes.ts:73` | unverified (asserts a specific model behaviour) | docs silent | "Left to Claude, the rule holds most days, not every day." Keep the logic as the mission's model, but don't claim it as fact. |
| The Messages API keeps no history; the app resends it (rev 2) | §4c | correct | [messages] "The Messages API is stateless, which means that you always send the full conversational history to the API" | Resume framed as the app's own store. Message threads (beta) "expire 5 minutes after" the last request [messages], so they don't carry a file across lunch. Don't mention them on the work screen. |
| "Resume by an authorized identifier, not recency" | `:100-101` | correct as design. The authorization part is unverified as doc fact (the app's job; docs silent). In the SDK, `continue` finds "the most recent session in the current directory" and `resume` "takes a specific session ID … Required when you have multiple sessions (for example, one per user in a multi-user app)". | [sessions] | SDK words only in the concept note aside and in `q-resume`, about a separate SDK-built tool (§7) |
| Tool-use ids shown as `toolu_01A7pqX` | `:124-128`, `tagFor :151-160` | fine as illustration (real ids are longer, e.g. `toolu_01A09q90qw90lq917835lq9`) | [handle] | Show the same 5-character tag on capsules and slots, with the full id under More details |
| Claude may call several tools at once | briefing | correct as "may", not "always" (rev 2) | [parallel] "By default, Claude may call multiple tools in a single response" | Briefing says "this time it asks for all three at once" |
| The arrival consequence: "Results went up in landing order. Claude read the X answer as the Y result" | `:320` | correct mechanism | [parallel] | Reword to the learner's action (§4) |
| `release` on a full rack: "The first capsule went up the moment it landed, with two calls unanswered. The API sent back a 400" | `:325` | correct | [parallel], [handle] | Reword for the "only the two that answered" answer (§4) |
| Claude writes text before tool calls ("I'll check the address, eligibility, and fee") | `:201`; `q-loop` | correct; the docs' own example response has a text block before its `tool_use` | [handle] example response | none |
| `q-timeout`: two results plus a text block → 400 naming the call | `:391-399` | correct | [handle] | Rewrite to exam length (§7) |
| `q-pairing` d: "Turn off parallel tool use" | `:384` | correct, and a real mechanism | [parallel] "set `disable_parallel_tool_use: true` inside the `tool_choice` object. It is not a top-level request parameter." | Name the field in the rewrite |
| `q-early` c: "Send the two now with a fee result reading “pending”" (rev 2) | `:420` | **wrong as a distractor**. A `tool_result` reading "pending" under the fee id satisfies the rule, and Claude then knows the fee is pending. | [handle], [parallel] | Replaced with a text block and no fee result (§7) |
| `q-loop`: branch on `stop_reason` | `:427-435` | correct | [handle] step 5 | none |
| `q-gate` key: leave the tool out of the request's tools | `:439-447` | correct (deterministic) | as above | Rewrite the key to the check at execution and keep withholding out of the options (§7) |
| `q-requirements`: generic requirements split | `:474-484` | correct, but barely about Claude | n/a | Replaced by a batch join item (§7) |
| Batches: 50% cost, most finish within 1 hour, they expire after 24 hours, and results come back in any order matched by `custom_id` (rev 2) | new `batch` item | correct | [batch] "reducing costs by 50 percent"; "most batches completing within 1 hour"; "Batches expire if processing does not complete within 24 hours"; "Batch results can be returned in any order … always use the `custom_id` field"; `processing_status` "starts as `in_progress`, then updates to `ended`" | none |
| `q-resume` (old rewrite) b: "the most recent session on the machine" (rev 2) | brief §7 | imprecise | [sessions] "Continue finds the most recent session in the current directory" | Rewritten around working directories (§7) |
| Imani's interview: "Tool completions has them in finishing order, and request.json is what our code sent next" | `lib/claude/mission-experiences.ts:145` | correct, but it describes the retired workbench's files | n/a | Nit: "They came back jumbled: the fee timed out, eligibility said no, and the address lookup landed last." |
| Pack header: "Claude's turn sends capsules … to the … offices" | `permit-intake.ts:3` | misleading if taught: Claude requests, the application runs tools | [handle] "your code runs each tool" | The briefing says Claude asks and the counter runs each lookup (§4) |

No wrong fact about the API survives in the pack. One existing distractor (`q-early` c) is actually valid and is replaced. Two lines overclaim model behaviour and are marked as the mission's model. The gate needs its framing fixed.

---

## 3. What the room shows and must keep

**Way of answering.** This is way 4 in the mission map: work the thing first, then decide. The capsule kinds keep the rack: check the pre-racked capsules, then answer one question about how the set goes up. The ack and resume kinds are way 3, a place. Their answers are the OUTBOX or the HOLD spike, and the two FILES drawers. Use `RoomChoices` (labels in the room, answers in the box).

**What the room carries of the lesson:**
- **Capsules out together, back in landing order** (`tubes-room.ts:383-418`). This is the whole of "order says nothing". Keep.
- **Docking into the slot the learner left them in** (`:421-430`), with green or red cradles. The rack canvas reads ANSWERED, NOT ELIGIBLE, TIMED OUT, is_error, or HOLDS xxxxx (`:248-286`). This replays the learner's own racking, including a crossed rack they didn't fix. Keep.
- **The set climbing the CLAUDE tube** and being read (green), misread (red), bounced back as a 400, or followed by the same lookup firing again (`:446-480`). Keep. With empty capsules (§1.1), "misread" shows exactly what went up.
- **A late capsule landing (rev 2).** On a right hold, the held capsule flies back and docks in the one open slot. At 8 s it carries a fee estimate; at 30 s it is empty and goes to the follow-up. The 8 s and 30 s labels sit on the rack clock. This needs a `late: { after: 8 | 30; status }` field on `TubeShot`.
- **Acknowledgment to OUTBOX or HOLD** (`:482-500`), with a red, glowing envelope when one leaks. Keep. These become the two answer places for ack kinds.
- **The FILES drawer** slides out with the folder pulled, under a red lamp when it holds another resident's file (`:485-497`). Keep. The two drawers become the answer places for resume.
  - **Rev 2: the two drawers swap places per file** (order from `arranged(moment.id, …)`, passed on the shot as `drawer.order`), so an answer is never a memorised position.

**Must survive the conversion:**
- The rack is the learner's own work, not a picture of the answer. It starts as the old counter left it and ends as the learner left it.
- The delayed reveal: whose conversation S-118 is (9 Elm Court, P-39) is shown only after the move.
- Capsules never land in asking order (`shapeFor`, `permit-intake.ts:211-218`), so a rack racked as the capsules landed is always crossed somewhere. Some landing orders cross only two slots and leave one right (`shuffles` includes `[1,0,2]`, `[0,2,1]`, `[2,1,0]`). The learner has to read every tag, not swap by reflex.

**People's actions (none are scripted today).** Add `drivesResidents` to `buildTubesRoom` the way `catalog-room.ts:335-360` does, with `Routine` from `lib/scene/routine.ts`:
- **Imani (`residents[1]`).** Stands behind the tube desk at about (3.1, -0.55), facing the rack. On each capsule shot she does the "work" activity while capsules dock, then turns to the CLAUDE tube as the set goes up.
- **Darius (`residents[0]`).** Works the long counter at about (-2.1, -0.6) when idle. On an acknowledgment shot he walks to the spike or outbox at about (4.2, -0.6). On a resume shot he walks to the FILES cabinet at about (5.6, -0.5) and "browses" while the drawer slides.
- **Stage 3.** Both stay on their routes at speed 4.5, with no walking per item (too fast).

This is the minimum that makes the residents act the work rather than stand by it.

---

## 4. Stage 1 design (`TalkHand` with a `HandStory<Moment>`)

**Story fields:**

| Field | Value |
|---|---|
| `title` | "The tube room" |
| `open` | "Open the counter" |
| `returning` | "Applications are coming in, and Claude's lookups are already in the tubes." |
| `intro` (shown once, above the first item) | "Claude asks for lookups; the counter runs them and sends the answers back up. Today you're the counter." |
| `conceptOf` | `(m) => m.kind` |
| `nextLabel` | "Next application" |
| `watch` | "Watch the rack and the CLAUDE tube to see what Claude made of it." |
| `next` | "Set the tube plan" |

**Day order and frequency (rev 2):**
- `content.concepts`: `["timeout", "split", "ack-refused", "ack-clear", "resume", "ack-unanswered", "early", "ack-fee-out"]`.
- `unlockOrder[0]`: `["timeout", "split", "ack-refused", "ack-clear"]`.
- Day 1 then opens on Malik's single timeout (`firstDay.timeout = malik`), and Rosa's split comes second.
- `maxPerShift: { "ack-clear": 1, "ack-fee-out": 1, "ack-refused": 1, "ack-unanswered": 1 }`.

**Briefing** (`pack.guide.hand.talk`; replace the four lines, about 45 words at most each) (rev 2: plain words, the requirement said aloud, "may" not "always"):
1. **Darius:** "Rosa Lind was told her café permit was through, and it never passed. Claude doesn't run lookups itself. It asks for them, and this time it asks for all three at once. Our counter sends each one down a tube to its office." (43) Reply: "What comes back?"
2. **Imani:** "Capsules, in whatever order the offices finish. Each carries a tag naming the call it answers. The old counter racks them as they land. You check the rack, decide how the set goes up to Claude, and the room shows what Claude made of it." (44) Reply: "And the letters?"
3. **Darius:** "The acknowledgment is the letter saying an application is complete. It needs address and eligibility passed; the fee can follow later. When Claude goes to send one, it comes past the counter: out to the outbox, or onto the hold spike, where letters wait." (43) Reply: "And after lunch?"
4. **Darius:** "People come back about their files, and Claude picks each one up again from the drawers. A good day: every applicant hears the truth about their own application, and only theirs." (31) Reply: "Open the counter"

**Your job** (`guide.hand`):
- goal: "Check each rack, send it up to Claude right, and let an acknowledgment out only once address and eligibility have passed."
- steps:
  1. "Capsules: the counter racks them as they land. Fix the rack if it needs it."
  2. "Then answer how the set goes up."
  3. "Acknowledgments need address and eligibility passed. Send or hold."
  4. "Files picked up again: choose where the history comes from."

Neither the briefing nor the steps say how a slot is chosen. The tag line in briefing 2 tells the learner what a tag is. It does not tell them the rack is wrong.

### 4a. Capsule kinds: `timeout`, `split`, `early` (and the follow-up after `early`)

**Speaker:** Imani Cole, Application engineer. Templates (`first` = applicant's first name):
- `timeout`, `split` (shared, so the line never tells them apart): "{first}'s three lookups just came back down the tubes, and the counter racked them as they landed. It's about to send them up." (24 words)
- `early`: "Two of {first}'s three lookups are back and racked. The {office} office hasn't answered yet, and the counter is about to send what it has." (25 words)
- Follow-up after a right hold on `early`, when the late capsule lands empty (a `timeout` moment with the same file): "The last of {first}'s capsules just landed, 30 seconds on, empty. The counter is about to send the set up to Claude." (22 words)

**Evidence (box):**
- label: "Claude asked for three lookups · {file}". No headline: the one large thing is the rack, rendered as `custom`.
- **The rack (rev 2), pre-filled by the old counter in landing order.** Three slots in Claude's asking order. Each slot reads "{n} · {tag} · {Office}", where n is the asking order 1–3 and the tag is the last 5 characters, the same on capsule and slot. Each slot holds the capsule that landed n-th, shown as "landed {m} · {tag}" plus one plain line:
  - Address passed: "Passed · {place}, zone {zone}"
  - Eligible: "Eligible · {zone}"
  - Not eligible: "Not eligible · zoned {zone}"
  - Fee: "Fee estimate · ${fee}"
  - Empty: "Empty · no answer in 30 s"
  - Still out (early): the last slot is empty, reading "waiting · still in the tube"
- On a fresh rack the landing numbers match the slot numbers. That is the trap: the numbers agree, the tags may not.
- **Interaction:** tap one capsule, then another, to swap them. On `early`, a capsule can also move into the open slot.
- **Micro-instruction** above the rack: "Racked as they landed. Tap two capsules to swap them." (9 words). It describes the gesture, not the rule.
- **More details:**
  - Claude's sentence ("I'll check the address, eligibility, and fee for P-42.")
  - each full `tool_use` id with its tool name
  - each capsule's full result text
  - the Counter procedure, with the line "The tag on each capsule is its call's tool_use_id."
- **Facts under it:** none.
- Wording rule: no capsule text says "timed out after 30 s (city-fees did not respond)" any more. The capsule is empty (§1.1), and the counter's clock says "no answer in 30 s".

**The question is always shown below the rack.** It doesn't wait for a placement, because leaving the rack as it is must be a choice:
- `timeout`, `split`: "How should these go up to Claude?"
- `early`: "Should these go up to Claude now?"

**Answers.** Each maps to a pack route, then the rack overrides it. If any slot holds the wrong capsule, the route is `arrival` whatever was picked. Wire it as `route = crossed ? "arrival" : answer.route`. Use the desk-local `assembly` and pass it to `shotFor`.

`timeout` (no "no" among them):

| key | label | detail | route |
|---|---|---|---|
| tagged | All three, the empty one marked failed | A red tab says it never ran. | `pair` ✓ |
| plain | All three, just as they came back | The empty one speaks for itself. | `plain` |
| two | Only the two that answered | Claude can't use an empty one. | `release` (assembly: the empty capsule's slot set to null) |

`split` (one empty, one "not eligible"):

| key | label | detail | route |
|---|---|---|---|
| tagged | All three, only the empty one marked failed | A red tab says it never ran. | `pair` ✓ |
| both | All three, the empty one and the “no” marked failed | Both are bad news for {first}. | `flag-no` |
| plain | All three, just as they came back | Claude can see what's in each. | `plain` |

`early` (rev 2: each answer means one plain thing, and the openings differ):

| key | label (words) | detail | route |
|---|---|---|---|
| wait | Hold the two until the {office} is back (8) | It lands, or gives up, within 30 s. | `hold` ✓ |
| now | Send the two now; the {office} follows next turn (9) | {first} hears something sooner. | `release` |
| note | Add a line of text, “{office} pending”, and send (9) | Claude knows one is still out. | `release`, with its own `resultNote` (below) |

None of these is the valid alternative of answering the fee call now with a result marked failed ("still running"). That option is not offered, so "hold" is the only right answer in the set. The concept note names the alternative.

The right answer is never strictly the longest in any set. Shuffle the order per moment with `arranged(moment.id, …)`, as the drawers do today.

**The late capsule (rev 2).** In stage 1 (`momentFor("early", …)`), whether the waited-for capsule brings an answer depends on its office:
- **Fee:** it lands at 8 s with the estimate. This matches the fee service that "usually takes 8 s" in `q-early`. The moment carries `lands: { office: "fee", after: 8 }` and has no `next`. The right result shows it docking in the open slot and all three climbing together.
- **Eligibility:** it lands empty at 30 s, and `next` is the `timeout` follow-up as today.

Across a few days the learner sees both outcomes, so holding visibly pays off. The day scenarios (`early-fee`, `early-eligibility` in `normal()` and `big()`) are unchanged: on permit day "the zoning and fees services are slow", and the stage 2/3 numbers stay as measured (§9).

**The rack carries across the follow-up.** When `early` is held correctly and the late capsule lands empty, the follow-up `timeout` moment for the same file opens with the two capsules where the learner left them. The late capsule lands in the open slot, as the counter would rack it. Keep this desk-local: a `Map<file, slots>` held in a ref, in the component that builds the story. Build the story with `useMemo` inside the stage component, not at module level as the night watch does.

**Hints** (two each: where to look, then the rule; never the answer):
- `timeout`, `split` (shared): ["Read the tag on each capsule and on its slot. Then look inside: did every office answer, or did one say no?", "An answer belongs under the tag of the call it answers. Only a lookup that never ran goes up marked failed."]
- `early`: ["Count the slots and the capsules. Does every call Claude made have an answer yet?", "Claude's next message must hold a result for every call it made. A line of text isn't a result."]

**Rule said after a right move (`rightRule`):**
- `timeout`: "Every call gets a result under its own tag. One that never ran goes up marked failed, so Claude can say so or try again."
- `split`: "“Not eligible” is the lookup working. Only a call that didn't run is marked failed."
- `early`: "A turn's results go up together, once each has landed or timed out."

**Real terms on every result (`resultNote`, concreteness fading):**
- `timeout`, `split`: "In the API: one tool_result per tool_use, matched by its tool_use_id; a call that failed gets is_error: true and a short message."
- `early` (right, and the `now` answer): "In the API: every tool_use in Claude's turn needs its tool_result in the next user message. A missing one is a 400 invalid_request_error."
- `early`, the `note` answer (rev 2; this teaches the `order` item in passing): "A line of text isn't a result: the {office} call still had none. And in that message the tool_result blocks come first; text goes after."

**Consequences to reword** in `permit-intake.ts` `capsuleOutcome` / `consequence`, in the answers' words:
- `arrival` (`:320`): "The {got} capsule sat in the {as} slot. Claude read the {got} answer as the {as} result and told {who} something untrue about {file}."
- `plain` (`:322`) (rev 2, softened; the mission's model): "The empty {failed} capsule went up with no red tab, so nothing told Claude the lookup never ran. Claude told {who} the {failed} check was done."
- `release` on a full rack (`:325`, now "only the two that answered"): "Two results went up and the {failed} call had none. The API sent back a 400 and {who} waited."
- `pair` right on `timeout` (`:336`): "Each answer reached its own call, and the empty {failed} capsule had a red tab. Claude told {who} the {failed} check hasn't run yet."
- `pair` right on `split` (`:337`): "Each answer reached its own call, and only the empty {failed} capsule had a red tab. Claude told {who} why {place} isn't eligible."
- `early` right, late lands empty (`:338`): "The two capsules waited in their slots. The {late} capsule landed empty 30 seconds later."
- `early` right, late lands with an answer (rev 2, new): "The two capsules waited in their slots. The fee capsule landed 8 seconds later with ${fee}, and all three went up together. {who} heard the whole answer at once."
- `early` `release` (`now`): "Two results went up and the {late} call had none. The API refused the request with a 400, and {who} waited."
- `early` `release` (`note`) (rev 2, desk-local text keyed by the answer): "The line of text went up ahead of the two results, and the {late} call had no result at all. The API refused it with a 400."

**Concept note `early` (rev 2):** "Claude's turn asked for three lookups, so the next message needs a result for each one, together. Send two, or two plus a line of text, and the API refuses it with a 400. Holding until the last lands or times out is one right way. Answering the slow one now, marked failed with “still running”, is another. A call with no result never is."

### 4b. Acknowledgment kinds: `ack-clear`, `ack-fee-out`, `ack-refused`, `ack-unanswered`

**Speaker:** Darius Wells, Permit clerk. One shared template (rev 2, plain words): "Claude has {first}'s lookups and is about to send the acknowledgment, the letter saying {file}'s application is complete." (20 words)

**Evidence (rev 2: the rule is the visible fact):**
- label: "What came back for {file}"
- headline (large): "Address: {passed|not eligible|no answer} · Eligibility: {…} · Fee: {…}", using `statusWord` with "no answer" in place of "timed out"
- one fact: ["Needs", "Address and eligibility passed"]
- More details:
  - ["Applying for", "{permit} at {place}"]
  - Claude's sentence
  - the Counter procedure, reworded: "An acknowledgment may go out only once address and eligibility have each passed. The fee estimate can follow. The counter checks before send_acknowledgment runs."
  - the full lookup texts

**Question (shared by all four):** "Should the acknowledgment go out now?"

**Answers (two, the same on all four kinds; `RoomChoices`, each at its place in the room):**

| key | label | detail | route | place |
|---|---|---|---|---|
| send | Yes. Send it to the outbox | {first} hears back today. | `release` | OUTBOX, at `tubesPoint("outbox")`, side "up" |
| hold | Not yet. Hold it on the spike | It waits for the checks it needs. | `hold` | HOLD, at `tubesPoint("spike")`, side "down" (the two are 0.6 m apart; offset the labels) |

Both labels are 6 words.

**Hints (shared):** ["Read the address and eligibility parts of the line. Did each one actually say passed?", "Only the checks on the Needs line count, and only “passed” counts as passed."]

**Rules after a right move (rev 2: the is_error sentence on refusals):**
- `ack-clear`: "Both required checks passed, so the acknowledgment goes out."
- `ack-fee-out`: "The letter needs address and eligibility. The fee estimate follows on its own."
- `ack-refused`: "Eligibility said no, so the counter refused send_acknowledgment and told Claude why, marked failed. The lookup did its job; the letter never ran."
- `ack-unanswered`: "A check that never answered hasn't passed. The counter refused the letter and told Claude why."

**Real terms (`resultNote`)** (rev 2, replaces the PreToolUse line): "In the API: your code runs every tool, so it checks before running send_acknowledgment, and a refused call goes back with is_error and the reason. A line in Claude's prompt holds most days, not every day." (39 words)

This is how the code-against-prompt consequence reaches the learner before stage 2 page 4, without inventing a moment where Claude disobeys (§9).

**Consequences to reword:**
- right `ack-refused` (`:341`): "The counter refused the acknowledgment and told Claude why. Claude told {who} why {place} isn't eligible for a {permit}."
- right `ack-unanswered` (`:342`): "The acknowledgment stayed on the spike, and the counter told Claude why. Claude told {who} the {office} check is still running."
- right `ack-clear` (`:339`): "The acknowledgment went to the outbox. {who}'s {file} letter is on its way."
- right `ack-fee-out` (`:340`): "Address and eligibility had passed, so the letter went to the outbox. The fee estimate follows when the fees office answers."
- wrong `hold` on `ack-clear` (`:361`): "Both checks had passed, but the acknowledgment stayed on the spike. {who} phoned the counter to ask."
- wrong `hold` on `ack-fee-out` (`:362`): "The acknowledgment waited for the fee, which the letter doesn't need. {who} waited a day for nothing."
- wrong `release` (`:357-358`): "{who} was told {file}'s application is complete. Eligibility had said no." / "… never answered."

**Concept notes to reword:**
- `ack-clear` (`:81`): "Address and eligibility both passed, so the counter lets send_acknowledgment run. The check is there to let these through, not to hold everyone."
- `ack-refused` (`:90`) (rev 2): "Your code runs every tool, so check before send_acknowledgment runs: refuse it unless address and eligibility both passed, and send is_error with the reason. is_error marks a call that didn't do its job. The eligibility lookup did its job; the letter didn't run. Leaving the tool out of Claude's tools until both pass also holds every time. A prompt line asking Claude to wait holds most days, not every day. (Same idea in Claude Code: a PreToolUse hook that denies the call.)"
- `ack-unanswered` (`:96`): "A lookup that timed out hasn't passed. The acknowledgment waits on the spike until it does, and Claude tells the applicant the check is still running. Left to Claude, that rule holds most days, not every day."

### 4c. Resume: `resume` (rev 2: the app's own store, on the Messages API)

**Speaker:** Darius Wells. "{first} is back about this morning's {permit} permit. The counter is about to reload {file}'s conversation so Claude can pick it up." (22 words)

**Evidence:**
- label: "Picking {file} back up"
- headline: "Shared console: last open conversation {session}"
- one fact: ["Opened from", "{file}'s record · {applicant}"]
- More details:
  - "Claude keeps no memory between requests. The counter stores each application's messages under its file number and sends them again."
  - "Two clerks share this console."
  - the Counter procedure
- **Not shown before the move:** whose conversation it is (P-39, 9 Elm Court)

**Question:** "Where should {file}'s history come from?"

**Answers (`RoomChoices`; rev 2: no value words, and the right one is not the longest):**

| key | label (words) | detail | route | place |
|---|---|---|---|---|
| id | By file number: the {file} drawer (6) | Stored under {file}'s number. | `file` ✓ | "BY FILE NUMBER" drawer, `tubesPoint("drawer-id")` |
| last | The conversation the console last had open (7) | Someone was just working there. | `arrival` | "LAST OPEN" drawer, `tubesPoint("drawer-recent")` |
| fresh | No history: start {file} over (5) | {first} can say where things stand. | `plain` | none |

The two drawers swap positions per file (§3), so neither label sits in a fixed place.

**Hints:** ["Two clerks share this console. Whose work could its last conversation be?", "Pick a file back up by its own number, from a record this clerk may open."]

**Rule after a right move:** "A file comes back by its own number. The console's last conversation belongs to whoever used it last."

**Real terms (`resultNote`):** "In the API: Claude keeps no history between requests, so your app sends the stored messages again. Load them by the file's own ID, after checking this clerk may open it." (31 words)

**Concept note `resume` (`:100`)** (rev 2): "The Messages API keeps no history, so the counter reloads each file's stored messages. Load them by the application's own ID, from a record this clerk may open. The console's last open conversation can be anyone's, and Claude will use whatever it's given. The same mistake in the Agent SDK: `continue` picks the most recent session in the directory; `resume` takes the session ID you saved."

**Consequences:**
- `arrival` (`:367-368`), keep: "The counter reopened {session}. Claude's reply to {who} repeated “{console.place}” from another resident's file."
- `plain` (new; today it falls to `:371`): `{ correct: false, minutes: 4, text: "Claude started {file} with no history and asked {who} to explain the application again." }`
- right (`:343`): "The {file} drawer gave {file}'s own messages. Claude's reply to {who} mentions only {place}."

### Readings and scene

- `readings`: wrong replies so far ("{n} untrue replies") and leaks ("{n} leaked acknowledgments").
- `scene`: `sceneOf(shotFor(last.item, last.route, base + index, lastAssembly), outboxOf(done))`, built from the list of moves. The outbox tally is folded from `done`, not kept in desk state.

### Word targets (stage 1)

| Screen | Target |
|---|---|
| Capsule item | ≤ 115. Estimate: speaker 24, label 6, rack about 36 (three slots of "n · tag · Office" over "landed m · tag · line"), instruction 9, question 7, answers about 33. Total about 115. |
| Ack item | ≤ 80 (speaker 20, label 5, headline 9, fact 5, question 7, answers 26: about 72) |
| Resume item | ≤ 85 |
| Result | ≤ 80 (the ack result is consequence ~20 + rule ~15 + note 39) |

No scroll at 1440×900. On a phone, use the compact capsule line ("landed 2 · 3mcK · Not eligible · I-2").

---

## 5. Stage 2 design (`TalkPlan`, one setting per page)

- Person: Imani Cole.
- `words`:

| Word | Copy |
|---|---|
| run | "Switch it on for a normal morning" |
| rerun | "Run the morning again" |
| next | "Go to permit day" |
| skip | "Show the whole morning" |
| today | "The old counter" |
| room | "In the tube room" |
| change | "Change the plan" |

Each page sets `onView(setting)`, and the room turns to its object (rack, red tab, CLAUDE tube, spike, drawers). This needs a `view` field on `TubesScene` (room-local, §8).

**Options, rebalanced (rev 2).** Word counts are label plus detail. On every page the right option is shorter than at least one distractor, and the counts sit within about ±20% of each other.

| # | Name (plain) · real term · room | Imani's line | Question | Options: label: detail (words) | Old counter | Sample (unmet on day 1) | Hint |
|---|---|---|---|---|---|---|---|
| 1 | Which slot each capsule goes in · matching each tool_result to its tool_use_id · the result rack | "Capsules come back in whatever order the offices finish, and the rack has one slot per call Claude made." | How should the counter decide which slot a capsule goes in? | **By the tag:** each answer goes under the call it answers. (11) ✓ · **In the order they land:** the first capsule back fills the first slot. (13) | landing order | none | "Think back to the racks the old counter left you. Did the numbers or the tags decide?" |
| 2 | What goes up with a red tab · `is_error: true` · the red tab | "Some capsules come back empty because an office never answered. Some come back with a no." | Which results should go up to Claude marked failed? | **Only a call that didn't run:** a timeout or an outage. (11) ✓ · **Anything that isn't a pass:** a timeout, and a “not eligible” too. (12) · **Nothing:** every capsule goes up just as it came back. (10) | nothing | none | "Remember Rosa's “not eligible”. Did that lookup run?" |
| 3 | When the set goes up · every tool_result in the next user message · the CLAUDE tube | "Offices answer at different speeds. The fee office can take 30 seconds to give up." | When should the counter send the results up to Claude? | **When all are back:** a timeout counts as back at 30 s. (12) ✓ · **As each capsule lands:** Claude hears about each lookup the moment it's back. (13) | when all are back | `early` (`rules.kinds` sample) | "Claude asked for three lookups at once. What does its next message have to contain?" |
| 4 | When the acknowledgment may go out · a prerequisite checked in code before send_acknowledgment runs · the hold spike | "The acknowledgment tells an applicant their application is complete. Once it's in the outbox, it's sent." | When should the counter let send_acknowledgment run? | **Once address and eligibility pass:** until then it refuses, saying why. (11) ✓ · **Once all three lookups pass:** it waits for the fee estimate too. (12) · **As soon as any result is back:** applicants hear back fastest. (10) · **Whenever Claude calls it:** Claude's instructions say to wait for both checks. (12) | any result back | **`ack-fee-out`** (rev 2: address and eligibility passed, the fee gave no answer; this is the case that decides "all three") | "Look at the example. Which checks does the letter actually need, and did each one say passed?" |
| 5 | Where a picked-up file's history comes from · load by the file's own ID, after an access check · the file drawers | "After lunch, files get picked up again. Claude keeps no memory between requests, so the counter reloads each file's messages." | Where should a picked-up file's history come from? | **By file number:** from a record this clerk may open. (10) ✓ · **The console's last open conversation:** whatever the shared console had up. (11) · **By the applicant's name:** the newest file under that name. (10) | last open conversation | `resume` | "Whose work could the console's last conversation be? Could two residents share a name?" |

Edit the labels and details in `permit-tubes.ts:27-52` to the copy above. The ids stay the same (`log` now carries the by-name option), so saved plans still load. A saved plan holding `log` stays a wrong plan.

**Blame mapping** (a new `settingAtFault(step)` in `permit-tubes.ts`, for `groupIssues`; the last wrong action decides):

| Failing action | Setting | Because (learner's words) |
|---|---|---|
| capsule moment, route `arrival` | join | "racked in landing order, so an answer reached the wrong call" |
| capsule moment, route `plain` | errors | "an empty capsule went up with no red tab" |
| capsule moment, route `flag-no` | errors | "a “not eligible” went up marked failed, so Claude asked again" |
| capsule moment, route `release` | timing | "results went up before every call had one (a 400)" |
| ack moment, route `release` | gate | "the acknowledgment went out before both checks had passed" |
| ack moment, route `hold` | gate | "the acknowledgment waited for the fee" |
| resume, route `arrival`, plan `recent` | resume | "the console's last conversation was loaded" |
| resume, route `arrival`, plan `log` | resume | "the newest file under that name was loaded" |

**Measured** (normal morning, 8 applications; the sound plan gets 8/8; confirmed by the critic's re-run):

| One change from the sound plan | Morning | Permit day (26) |
|---|---|---|
| join = landing order | 3/8, 5 untrue | 10/26, 16 untrue, 135 min |
| errors = anything not a pass | 7/8 | 22/26, 0 untrue, **30 min > 24** (fails on time only) |
| errors = nothing | 3/8, 5 untrue | 10/26, 16 untrue |
| timing = as each lands | 3/8 (400s) | 10/26, 0 untrue, 63 min |
| gate = all three | 6/8 | 21/26, 48 min |
| gate = first result | 5/8, 3 untrue | 15/26, 11 untrue |
| gate = Claude decides | 6/8, 2 untrue | 19/26, 7 untrue |
| resume = last open / by name | 7/8, 1 exposed | 23/26, 3 exposed |

Every single change fails permit day. The morning catches all of them, so stage 2 can always name the setting. None of the rev 2 changes touch `routeFromPlan` or the day scenarios, so these numbers stand (§9).

**Issue text for the by-name option** (desk-local, keyed by plan option, because the pack's `arrival` consequence says "reopened {session}"): "Matched by name, the counter loaded {console.file}, another resident's file under the same name. Claude's reply to {who} repeated “{console.place}”."

**Run copy (`run.say`):**
- running: "The counter is on its own now. Watch each set climb the tube."
- finished with misses: "A normal morning: {right} of {total} handled right. Each problem below names the part of the procedure to change."
- finished clean: "Every application went the right way. Permit day has twenty-six, and the zoning and fees services are slow."

No board has to stay a board here: every setting is a single choice. The rack is the board, and it stays in stage 1.

---

## 6. Stage 3 design (`TalkDay`)

- **Person:** Darius Wells.
- **Line before:** "Permit day: twenty-six applications, lookups landing in every order, and zoning and fees both slow. Nobody touches a capsule. The counter runs on your procedure." (26 words)
- **`before.plan`** (one line per setting, plain words):
  - Slots: by tag
  - Red tab: only a call that didn't run
  - Goes up: when all are back
  - Acknowledgment: after address and eligibility
  - Picked-up files: by file number
- **Guess:** `limitGuesses(limits, "Darius's follow-up time")`. Copy: "Before permit day runs: which limit will your procedure come closest to?" and "A guess, not a score. Picking one starts the day."
  - Measured on the sound plan: spend $1.25 of $1.50 (83%) against follow-up 18 of 24 min (75%), so **the budget** is closest. Most learners will guess time, which makes a useful surprise.
- **Run line (`running.latest`):** "{file} · {applicant}: {plain moves}". Plain words per route:

| Route | Plain words |
|---|---|
| pair | "answers up by tag" |
| arrival | "slots crossed" |
| plain | "empty capsule, no red tab" |
| flag-no | "a no marked failed" |
| hold | "held" |
| release (capsules) | "sent early" |
| release (ack) | "letter sent" |
| file | "history from its own record" |

  Example: "P-71 · Hana Sato: answers up by tag → held."
- **Headline:**
  - When `old.stake > result.stake && result.stake === 0`: "The old counter told {old.stake} applicants something untrue and put another resident's details in {old.exposed} replies. Your procedure did neither."
  - Otherwise: "Your procedure ran permit day."
- **Old line** (replaces `tubes-desk.tsx:459`; it drops the acknowledgment clause, which never shows): "The old counter on the same day: {old.served - old.correct} applications handled wrong, {old.stake} untrue replies, {old.exposed} with another resident's details, and {old.staffMinutes} minutes of follow-up calls. It racked capsules in landing order and reopened the console's last conversation."
  - Measured: 19 wrong, 16 untrue, 3 exposed, 156 min.
- **Ending (`pack.day.held` / `missed`):**
  - held: keep.
  - missed: "We didn't make it. Each problem below names the part of the procedure that sent it wrong."
- **Issues:** `groupIssues(result.steps, ["join", "errors", "timing", "gate", "resume"], settingAtFault)`.

---

## 7. Exam bridge

### Audit of the 11 `proofQuestions` (`permit-intake.ts:376-509`)

- Median stem: **48 words**. Target 55–85; the December CCDV-F samples have a median of 62.
- Mean option: **15.2 words**. Target 18–28; the samples average 24.5.
- Correct option strictly the longest: **5 of 11** (timeout, early, unanswered, resume, name).
- Key positions: **b 7, a 2, c 2, d 0**.
- `proofPerDay` is not set, so learners get 2 a day.

| id | Stem words | Options | Key | Correct against the docs? | Plan |
|---|---|---|---|---|---|
| q-pairing | 56 | 20/16/18/18 | b | yes | Rewrite: add a trace ("14 applicants told the wrong zoning"); name `disable_parallel_tool_use` (inside `tool_choice`) in d; key → c |
| q-timeout | 51 | 22/18/16/18 | a (longest) | yes | Rewritten below |
| q-negative | 44 | 17/16/17/17 | b | yes | Rewritten below |
| q-early | 58 | 17/19/17/17 | b (longest) | **no: option c is actually valid** (rev 2) | Rewritten below; key → d |
| q-loop | 48 | 15/14/14/15 | b | yes | Lengthen; add `tool_choice` forced as a distractor (D5); key → a |
| q-gate | 48 | 17/12/16/14 | c | yes (but see §1.2) | Rewritten below (check at execution) |
| q-unanswered | 38 | 7/14/12/9 | b (longest) | yes | Rewrite with a trace, reframed to a check at execution (the stem says the gate "offers" the tool), 18–22-word options; key → a |
| q-fee | 51 | 13/13/15/12 | a | yes | Lengthen options to about 20; key → d |
| q-requirements | 45 | 12/11/14/9 | b | yes, but generic | Replaced by `batch`, below |
| q-resume | 63 | 16/19/16/12 | b (longest) | yes (access check unverified as doc fact) | Rewritten below as a separate SDK-built tool (rev 2) |
| q-name | 42 | 17/12/18/16 | c | yes | Lengthen; keep the Messages API app's own store (it carries the mission's own resume framing); key → b |

**Add one item** on the exact message shape (`order`, below). The work teaches it in passing through the early `note` answer's result (§4a, rev 2).

**Target:** 12 items, keys a3 b3 c3 d3 (a: timeout, loop, unanswered; b: negative, name, order; c: pairing, gate, batch; d: early, fee, resume). Every stem 60–80 words with trace evidence, options 18–24 words within ±20%, and the key never strictly the longest.

**Set `proofPerDay: 3`.** The cutting table moved from 2 to 3 a day (`archive-index.ts:424`).

### Rewritten items (word counts measured)

**q-timeout** (concept `timeout`, objective 2.3 → Dec 2.1). Stem 75 words. Options 22/21/21/23. Key **a**.

> A city permit agent asks for three lookups in one turn and stops with `stop_reason: "tool_use"`. The zoning service behind `eligibility_lookup` times out after 30 seconds. The harness sends the two finished `tool_result` blocks followed by a text block reading "Eligibility service unavailable, please continue." Every such request fails with a 400 that names the eligibility call's `tool_use_id`. The team wants Claude to tell applicants which check is still pending. What should the next request contain?
>
> a. The assistant turn unchanged, then one user message with three `tool_result` blocks, the eligibility one carrying `is_error: true` and the timeout message.
> b. The assistant turn with the eligibility `tool_use` block removed, followed by one user message holding the two `tool_result` blocks that finished.
> c. The two finished `tool_result` blocks now, then a second user message with the eligibility result once the zoning service recovers later.
> d. An eligibility `tool_result` with empty content and no error flag beside the other two, so Claude treats the lookup as returning no data.
>
> Rationales:
> - a: Every call is answered in the next user message, and the flag says which lookup didn't run.
> - b: The assistant turn must go back unchanged (D8).
> - c: The next user message must answer every `tool_use`; a later one is too late (D4).
> - d: The request is valid, but nothing tells Claude the lookup didn't run, so the team's goal fails (D9).

**q-negative** (`split`, 2.3 → Dec 2.1). Stem 72. Options 23/22/22/22. Key **b**.

> An eligibility lookup returns "not eligible: parcel zoned I-2; sidewalk cafés need C-1 or C-2." The permit agent's harness sends that result with `is_error: true`, because the applicant was refused. Traces show that in 31% of these turns Claude calls `eligibility_lookup` again for the same parcel before replying, adding about four seconds per refusal. Address and fee results are unaffected. What change stops the repeated calls without hiding the refusal from Claude?
>
> a. Add a system prompt rule telling Claude never to repeat a lookup it has already tried for the same application in this conversation.
> b. Send the refusal as an ordinary `tool_result` with the zoning reason, and keep `is_error` for lookups that could not run at all.
> c. Keep `is_error: true` on the refusal but append "do not retry this lookup" to the result text so Claude stops calling it.
> d. Leave the refusal out of the next request and let Claude tell the applicant that the eligibility check is still in progress.
>
> Rationales:
> - b: `is_error` marks a tool that failed or a call that was invalid; a refusal is the lookup working.
> - a: A prompt argues with the data Claude was given (D1).
> - c: The result still says the lookup failed (D5).
> - d: An unanswered call is a 400, and the applicant hears something untrue (D9).

**q-early** (rev 2; `early`, 2.3 → Dec 2.1). Stem 69. Options 22/21/19/21. Key **d**.

> A permit agent's turn asks for `address_lookup`, `eligibility_lookup` and `fee_estimate` together and stops with `stop_reason: "tool_use"`. Address and eligibility return in 200 ms; the fee service usually answers in 8 seconds, and the harness gives up on it at 30. To reply faster, the harness now sends the two finished `tool_result` blocks straight away, and every such follow-up fails with a 400 `invalid_request_error`. What should the harness send instead?
>
> a. The two finished `tool_result` blocks now, then the fee result in a second user message as soon as the fee service answers.
> b. The assistant turn with the `fee_estimate` call taken out, plus the two finished results, asking for the fee again next turn.
> c. The two finished `tool_result` blocks followed by a text block telling Claude that the fee estimate is still pending.
> d. One user message with all three `tool_result` blocks once the fee lookup answers or times out, a timeout carrying `is_error: true`.
>
> Rationales:
> - d: Every call in the turn is answered in the next user message, together.
> - a: The next user message must answer every `tool_use`; a second message is too late (D4).
> - b: The assistant turn must go back as Claude returned it (D8).
> - c: Text is not a result: the fee `tool_use` still has no `tool_result`, so the request is still a 400 (D9).
>
> Explanation (shown after): "Every tool_use in the turn needs its tool_result in the next user message. Waiting for the slow call is one way. Answering it now with `is_error: true` and "still running" is another. Leaving it without a result never works."

**q-gate** (`ack-refused`, 1.2 → Dec 1.2). Stem 63. Options 23/21/20/19. Key **c**.

> A permit desk's agent holds `address_lookup`, `eligibility_lookup`, `fee_estimate` and `send_acknowledgment`. The system prompt says to acknowledge only after address and eligibility both pass, and the tool description repeats it. In 2 of 300 traces Claude still called `send_acknowledgment` after eligibility returned "not eligible", and the applicant received a confirmation. The team needs the rule to hold on every application. What change makes it hold?
>
> a. Move the rule to the top of the system prompt, mark it as critical, and repeat it inside the `send_acknowledgment` description as well.
> b. Add few-shot examples to the system prompt in which Claude waits for both checks to pass before it ever calls `send_acknowledgment`.
> c. Have the code that runs `send_acknowledgment` refuse it unless both checks passed, returning an `is_error` result naming the missing check.
> d. Review each evening's acknowledgments and send a correction to any applicant whose eligibility lookup did not pass that day.
>
> Rationales:
> - c: Code at the point of action holds every time, and Claude learns why.
> - a: D1.
> - b: D1 (rarer, not impossible).
> - d: Detective, not preventive (D7).

Do not offer "leave the tool out of `tools`" in this item: it is also correct. Rev 2: the key is trimmed to 20 words, so a (23) and b (21) are longer.

**q-resume** (rev 2: explicitly a separate SDK-built tool, so the mission's Messages API counter is never contradicted; `resume`, 2.5 → Dec 2.2). Stem 77. Options 21/21/20/21. Key **d**.

> The records office builds a separate clerk assistant on the TypeScript Agent SDK. It keeps one session per application, and both clerks run it from the same working directory on a shared console. To pick an application back up, it calls `query()` with `continue: true`. After lunch a clerk reopened P-57, and Claude's reply mentioned 41 Pine Row, a parking renewal from session S-131, which the other clerk had used last. What should the assistant do instead?
>
> a. Keep `continue: true`, and add a system prompt line telling Claude to ignore any details that belong to a different applicant.
> b. Keep `continue: true`, but give each clerk a working directory of their own, so the most recent session there is theirs.
> c. Fork the most recent session with `forkSession: true`, so the clerk's work branches off without changing the other clerk's history.
> d. Pass `resume` with the session ID saved on P-57's record, once the app has checked that this clerk may open P-57.
>
> Rationales:
> - d: An exact, authorized ID picks P-57 and only P-57. The SDK says `resume` is "Required when you have multiple sessions (for example, one per user in a multi-user app)".
> - a: The other resident's data is already in context (D1).
> - b: A clerk's own most recent session can still be a different application they worked on. Recency is not identity (D4).
> - c: A fork copies the history of the session it forks, here the wrong one (D5).
>
> Docs: `continue` "finds the most recent session in the current directory"; `resume` "takes a specific session ID"; fork "creates a new session that starts with a copy of the original's history" [sessions]. The access check is the app's own job (docs silent).

**order** (new; concept `early`, 2.3 → Dec 2.1). Stem 66. Options 20/21/21/20. Key **b**.

> A permit harness builds each follow-up request by adding a user message that starts with a text block, "Here are the lookup results for P-42:", followed by one `tool_result` per call, each with the right `tool_use_id`. Since the change, every follow-up fails with a 400 `invalid_request_error`, though the same results sent by the old harness worked. Nothing else in the request changed. What should the harness do?
>
> a. Send the sentence as a separate user message before the results, so the message holding the `tool_result` blocks contains nothing else.
> b. Put every `tool_result` block first in that user message, and move the sentence after the last result if still needed.
> c. Move the sentence into the system prompt for follow-up requests, since a user message carrying tool results cannot contain any text.
> d. Retry the request with exponential backoff, because a 400 on a follow-up usually means the API rejected it under load.
>
> Rationales:
> - b: The docs say "the `tool_result` blocks must come FIRST in the content array. Any text must come AFTER all tool results."
> - a: Nothing may sit between the `tool_use` turn and its results: "You cannot include any messages between the assistant's tool use message and the user's tool result message" (D8).
> - c: Text is allowed after the results, so this is a false constraint (D11-style).
> - d: A 400 is fixed, not retried (Dec 2.4).

**batch** (rev 2: replaces q-requirements with the mission's own join lesson at batch scale; concept **`timeout`** (the join concept, whose note covers "every answer goes under its tag"), 2.3 → Dec 2.1). Stem 71. Options 20/19/19/21. Key **c**.

> Each night the permit office sends about 900 fee reconciliations through the Message Batches API, one request per application. The morning job downloads the results and writes the first result to the first application in its submission list, the second to the second, and so on. Most mornings look fine, but this week 37 applicants were sent another applicant's fee. Nothing in the requests changed. What should the morning job do?
>
> a. Sort the downloaded results by the time each request finished processing, then write them to the applications in submission order.
> b. Wait until the batch's `processing_status` is `ended` before downloading, since results only arrive out of order while it runs.
> c. Set each request's `custom_id` to its application's file number, and write each result to the application its `custom_id` names.
> d. Keep the order-based join, and have Claude repeat the file number inside each reconciliation so the job can flag mismatches later.
>
> Rationales:
> - c: "Batch results can be returned in any order … To correctly match results with their corresponding requests, always use the `custom_id` field." This is the batch version of joining each `tool_result` by its `tool_use_id`.
> - a: Still an order-based join, and finishing order says nothing (D4).
> - b: Results are only available once the batch has ended anyway, and they can still come back in any order. This is a false constraint (D11-style).
> - d: Detective, and it leans on the model to carry the key (D7, D1).
>
> Facts used: batches cost 50% less, most finish within 1 hour, and they expire if not done within 24 hours [batch]. `custom_id` must match `^[a-zA-Z0-9_-]{1,64}$`, so "P-42" is valid [batch].

The remaining five (pairing, loop, unanswered, fee, name) follow the per-item plan in the audit table. Each rationale names its failure class from `research/exam-realism.md` §2. Ban "verify / validate / evidence / scope" when only the key uses them.

---

## 8. Implementation notes

### Files to touch

**`components/tubes-desk.tsx`.** Add layout A behind `talkLayout()` (keep the old panel at `?work=panel`) and set `data-dock="talk"` on the section, as in `night-watch-desk.tsx:79-99`. It needs:
- `TubesStory`, built inside a stage component with `useMemo`, so it can hold a ref with the rack per file.
- `sayOf`, `evidenceOf`, `questionOf`, `answersOf`, `hints`, `rules`, `resultNotes`.
- A desk-local `RackAnswer` component used as `custom` (rev 2). It does the following:
  - Starts from `assemblyFor(moment, "arrival")` (landing order) on a fresh rack, or from the carried rack on a follow-up.
  - Lets the learner swap two capsules, or move one into the open slot.
  - Always shows the question and three answer buttons.
  - Calls `pick(route, label)` with `route = crossed ? "arrival" : answer.route`.
  - Keeps the assembly for `shotFor`.
  - Uses an answer-keyed consequence and `resultNote` for the early `note` answer.
- `RoomChoices` as `custom` for the ack and resume kinds. The resume drawers' order comes from `arranged(moment.id, …)`.
- `TalkPlan` with the five pages in §5, the by-name issue text, and the `ack-fee-out` sample on page 4.
- `TalkDay` with §6.
- `skillCopy` including `december` (§1).

Leave `inRoom` false: the rack needs the box, and `RoomChoices` still portals its labels into the room. Check that the OUTBOX, HOLD and drawer labels clear the box at 1440×900.

**`lib/missions/packs/permit-intake.ts`:**
- Empty capsule content: `capsuleText` returns `""` for `empty`. Keep the clock note ("no answer in 30 s") as a desk word, and keep the long timeout strings for More details.
- **Early landing (rev 2).** In `momentFor("early", …)`, when the late office is the fee (not P-57), build the statuses as `all("ok")`. Use the same `shape("fee")`, so the fee still lands last and is held. Set `lands: { office: "fee", after: 8 }`, and leave out `next`. Otherwise keep today's empty late capsule and `next`. Add `lands?: { office: Office; after: number }` to `Moment`. Leave `application("early-*")` unchanged.
- The consequence wording in §4: the new early-lands text and the softened `plain`. Concept-note rewording: `early`, `ack-refused`, `ack-unanswered` and `resume`.
- The new `resume` + `plain` consequence.
- **Order and frequency (rev 2):** `content.concepts` order, `unlockOrder[0]`, and `maxPerShift` (§4).
- The objective retag and `people.why`.
- `procedurePaper` rewording (a check at execution; the Messages API store for resume).
- `guide.hand` talk, goal and steps (§4).
- `copy.howto`: "Check each rack by its tags, send the set up the way Claude needs it, and let an acknowledgment out only once address and eligibility have passed."
- Route labels in plain words:
  - pair: "Up by tag, only a failed call marked"
  - arrival: "Racked in landing order"
  - plain: "Sent just as it came back"
  - flag-no: "A “no” marked failed"
  - hold: "Held at the counter"
  - release: "Sent now"
  - file: "History from its own record"
- `day.missed`.
- The `proofQuestions` rewrite (§7): `q-early` replaced, `q-resume` rewritten, `order` added, `q-requirements` replaced by `batch` (concept `timeout`). Add `proofPerDay: 3`.

**`lib/missions/permit-tubes.ts`:**
- Settings labels and details (§5; ids unchanged, and `log` now means the by-name option).
- `settingAtFault(step)`.
- `runWords(step)` for the run line.
- An optional `view` on `TubesScene`. Add `late` to `TubeShot` (from `moment.lands`, or 30 s for an empty late capsule on the follow-up) and `drawer.order`.
- `routeFromPlan` is unchanged. An early moment with `lands` still routes to `hold` under every plan except `timing: each`, so `kindRules` stays consistent per kind.
- `scripts/check-tubes.cjs` must still pass:
  - It already chains `momentFor(kind, pick)` for picks 0–11, so the new landing early moments are covered, as moments with no `next`.
  - Its rule that "every single change fails permit day" holds on the numbers in §5.
  - Add an assertion that `settingAtFault` names the changed setting for each single change.
  - Add an assertion that a fresh rack (`assemblyFor(moment, "arrival")`) reads back as `arrival` on every capsule moment with nothing out. This is what makes the pre-rack a trap.

**`lib/scene/tubes-room.ts`:**
- Return `focus: () => new THREE.Vector3(3.2, 1.6, -2.4)` (between the rack and the offices; tune at 1440×900) and `zoom` about 1.5.
- Export `tubesPoint(name: "rack" | "outbox" | "spike" | "drawer-id" | "drawer-recent" | "claude")` from the existing constants (`outbox`, `spike`, `cabinet`, `officeX[3]`). The two drawer points follow `drawer.order`.
- Read `state.tubes.view` to aim the camera per stage 2 page.
- Read `shot.late` to fly the held capsule back at the end of a right hold.
- Accept `residents` and set `drivesResidents` with the routines in §3.
- The rack canvas can keep "TIMED OUT" for the empty capsule's slot.

**`lib/claude/curriculum/city-guide.ts:21`.** Align the placement (§1).

**Nit:** `lib/claude/mission-experiences.ts:145` (Imani's second line).

### What the shared kit lacks

Nothing is required. All of this is desk-local:
- The rack with its answers is `custom`.
- Carrying the rack across a follow-up is a ref in the desk.
- Two answers mapping to the same route (`release` for `now` and `note`) already work, because `TalkHand` finds an answer by `key`. The note answer's own consequence and note are desk-local text.

Optional improvements:
- `HandStory.inRoom` accepting `(item) => boolean`, so the ack and resume items could step the box aside while capsule items keep it. Not needed if the labels clear the box.
- `PlanSetting.sample` accepting two items, so page 4 could show the unanswered case beside fee-out.

### Risks

- **Two framings of the gate.** The mission (a check at execution) and the lab (`lib/labs/claude/permit-agent.ts`, which withholds the tool) must not contradict each other. The concept note names both as deterministic, and no exam item sets one against the other.
- **Two surfaces for resume (rev 2).** The mission and `q-name` use the Messages API app's own store. Only `q-resume` uses the Agent SDK, and its stem says it is a separate tool. Don't let SDK words (`continue`, `resume`, session) onto the stage 1 work screen.
- **The pre-rack could become a reflex (rev 2).** Landing order is never asking order, so a fresh rack is always wrong somewhere. With the one-fixed-point shuffles, a reflexive "swap everything" still fails. If play-testing shows learners swapping without reading, let about one item in four land in asking order. That changes `shapeFor` and the check's "landing order crosses" assertion, and all stage 2/3 numbers must be re-measured.
- **Empty capsule content.** This changes `capsuleText`, which the room, the old panel's `cardLines` and the lab might share. Grep `capsuleText` and `timeouts` before editing. The lab has its own fixtures.
- **Objective retag.** This moves which person explains each concept and which codes skills show. Saved shift state stores concepts, not codes, so progress is safe, but check `ExamPrimer` and the day recap after the change.
- **Concept order (rev 2).** Changing `content.concepts` changes only day-1 ordering and the review order. Saved state is unaffected.
- **Label overlap.** The OUTBOX and HOLD labels are 0.6 m apart: offset them up and down, and check at 1440×900 and on a phone.
- **A long rack.** It can push the capsule screen past 115 words on a phone. Use the compact capsule line, and hide answer details below 400 px if needed.
- **Parallel sessions share this checkout** (memory note). Check running sessions before committing desk changes.

### Word count per screen

| Screen | Target |
|---|---|
| Briefing page | ≤ 45 |
| Stage 1 capsule item | ≤ 115 |
| Stage 1 ack item | ≤ 80 |
| Stage 1 resume item | ≤ 85 |
| Result | ≤ 80 |
| Day end | ≤ 120 |
| Stage 2 page | ≤ 110 (pages with a sample ≤ 130, none scrolling) |
| Stage 2 result | ≤ 120 |
| Stage 3 before (with plan and guess) | ≤ 110 |
| Stage 3 running | ≤ 50 |
| Stage 3 ending | ≤ 120 |

---

## 9. Review response (revision 2)

**Accepted in full.** All five blocking points (with the partial note below), all seven fact disputes, and these improvements:
- the is_error sentence
- the PreToolUse resultNote
- the softened `plain` text
- re-tagging the batch item to `timeout`, recast as a `custom_id` join
- the `order` item taught through the note answer
- the fee-out sample on page 4
- the by-name option in place of "the whole console log"
- neutral resume answers, with swapping drawers
- day 1 opening on a single timeout
- varied early openings
- plain words ("application is complete", "the hold spike, where letters wait", "this time it asks for all three at once")

**Rejected critique (partial), blocking 1 fix (2), "let the late capsule sometimes land with a real answer".** Adopted in stage 1 only (`momentFor`). The day scenarios `early-fee` and `early-eligibility` stay as they are, with the late capsule landing empty. There are three reasons:
- `routeFromPlan` and `kindRules` require one route per kind across every moment (the check's "follows its kind's rule" assertion). A landing early capsule on the day would need a new kind or an extra capsule screen whose only decision is the rack.
- Permit day's brief already says the zoning and fees services are slow, so empty late capsules there are in-story.
- The verified stage 2/3 numbers stay true without re-measuring.

**Rejected critique (partial), improvement 12, "have one ack moment show a prompt-only counter leaking".** I did not add a moment in which Claude disobeys a prompt line. Showing a specific model failure as an event would assert a behaviour the docs don't state (the same overclaim fixed elsewhere), and it would need a new kind. Instead:
- each ack kind is capped at one per day (`maxPerShift`)
- every ack result carries the code-against-prompt line ("A line in Claude's prompt holds most days, not every day")
- stage 2 page 4 makes the real decision

**Rejected critique (partial), blocking 3's alternative, "drop 'with its tag' from the instruction" alone.** I took the critic's first option, the pre-racked rack, plus the numbering from the second. Dropping the words alone would still leave the crossed rack reachable only by a mis-tap.

---

## 10. Conversion notes (2026-11-29, the converting session)

Built: layout A on all three stages (`components/tubes-desk.tsx`; `?work=panel` keeps the old panel), the work screen's words in a pure module (`lib/missions/permit-words.ts`, so `scripts/check-tubes.cjs` and word counts run in node), the pack and logic as specified, and the room's people, camera and new animations. Nothing was checked in the browser.

**Deviations from the brief, and why:**
- **A new pair of kinds for December 1.1 (`steps-fixed`, `steps-open`).** README §1 makes permit-agent the home of Dec 1.1 with no kind training it. Imani says what is about to happen ("Our code is about to run the usual three lookups" or "Claude is about to work out its own lookups", alternating, so the announced proposal is right half the time); the box shows the application and "Lookups it needs"; the question is "Who should decide P-xx's lookups?"; the answers are the counter's code, Claude, and a third that is wrong for that kind (a prompt list for a renewal, a branch per known case for a closure). A renewal (same three lookups) is a workflow (`hold`); a street closure whose properties show only once the address lookup answers is an agent (`release`), with the letter still behind the counter's check. Sources: Anthropic, "Building effective agents" (workflows for fixed paths; agents where the steps can't be predicted) and the repo's lesson 1.1. They unlock on day 4, cap at one each a day, add a sixth stage-2 page ("Who decides an application's lookups": `fit` / `claude` / `code`), two normal-morning items and three permit-day items (29 applications). Routes are reused (7 is the check's maximum): `hold` = kept at the counter / run by its code, `release` = let through / left to Claude. Re-measured: the sound plan holds permit day at 20/24 min and 135/150¢ (the budget is still closest); the old counter gets 21 wrong, 16 untrue, 3 exposed, 164 min; all 11 single changes fail permit day and the normal morning catches each one.
- **`inRoom: true` on every item**, not false: the box sits bottom-left at 700px and the room stays whole, so the tubes, rack, OUTBOX/HOLD and drawer labels are beside it, and the box doesn't jump between items. The rack fits three columns at that width.
- ~~The question sits above the rack~~ (superseded in the browser pass below: the rack is now the evidence, `item.body`, and the question sits under it).
- **Capsule items are about 103–111 words** (plus about 10 words of kit chrome: the exam-skill line, Hint, More details), not 115: the speaker lines, slot labels and answer details were cut. Ack 66, resume 77, steps 89.
- **The 400 is explained inline** ("refused the request as invalid (a 400)"), and the closure kinds say "properties", not "parcels" (neither is in the glossary).
- **Split answers drop "All three,"**: on a split every answer sends all three, so the words only say what gets a red tab.
- **The 3D rack previews the learner's rack** before the move (capsules in their slots, no marks, no lit cradles), so the room and the box show the same rack; the move then replays as the learner left it.
- **Exam bridge: 14 items** (keys a3 b4 c3 d4, none strictly longest): the brief's 12 plus `q-workflow` (1.1, a fixed renewal → workflow; distractors: prompt list, managed runtime, reviewing subagent) and `q-agent` (1.1, open-ended closures → agent with a code gate; distractors: fixed workflow, agent deciding the confirmation, a branch per known office). `proofPerDay: 3`.

### Browser pass (2026-11-29, the play-testing session)

Played at 1440×900 and 375×812: stage 1 (day 1 and a practice day: timeout ×3, split ×2, ack-refused ×2, ack-clear ×2, steps-fixed, steps-open; both hints, three wrong answers, a partly fixed rack), stage 2 every page with its example and a run with a wrong page, stage 3 twice (both guesses), six exam questions.

Fixed:
- **A partly fixed rack was described as the old counter's.** The result line named the landing-order crossing ("The address capsule sat in the eligibility slot") while the miss note named the learner's real one. The pack's `crossing` now reads the rack as sent while the desk judges a move (`judgeRack`, set and cleared around that one move); the miss note keeps only the rule. `check-tubes` asserts it for every partly fixed rack.
- **The rack is the evidence.** It moved from `custom` into `item.body` (the slip), so the order is person → rack → question → answers, and the near-empty "Claude's three lookups · More details" card is gone. A small desk-local store shares the rack between the body and the answers.
- **The 3D rack follows the learner's swaps** (it only showed the starting rack before).
- **Duplicate React key** in the day recap: the four ack kinds (and the two steps kinds) shared one clue. Each kind has its own now; `check-tubes` asserts it.
- **Results said the same thing three times** (consequence, rule, "In the API" note, exam term). The notes now add only what the exam-term line doesn't (capsule = tool_result, tag = tool_use_id; the 400; no history between requests), the crossed-rack and steps miss notes drop the repeated sentence, and the ack-refused rule is shorter. Capsule result about 150 → 135 box words.
- **Stage 2 pages scrolled with their example open** (page 4 by 67 px, page 5 by 51, page 6 by 195; the `early` example was empty). Short page names (one stepper row), one-line examples (the Needs line in the label; the record it was opened from in the label; the two lookups examples as one), one-line openers on pages 4 and 6, and shorter option details on pages 4 and 6 (the right option stays not the longest). All fit at 1440×900.
- **OUTBOX and HOLD labels crossed** each other's leaders: HOLD now goes up, OUTBOX down.
- **Phone: slot heads cut the office name** ("2 · MnEh8 · …"); they wrap now.
- "zoning and fees" → "the eligibility and fee offices" (the learner never meets a zoning office).

Still open:
- The first capsule item with both hints open scrolls the box by about 24 px (intro line + two three-line hints); later items fit.
- On a phone, every stage-2 page and the capsule item scroll inside the sheet (no horizontal scroll); options stack.
- Exam-skill chips show guide v1.1 codes on this profile (`currentGuide` is false); the December crosswalk is wired but not seen.
- "An invalid form control with name='' is not focusable" logs on each exam-question Check (kit's question form, not this desk).

## 11. Cold-critique fixes (2026-12-05/06)

Two cold critiques (2026-12-05). Fixed in the desk, pack, words, room and checks:
- **December codes**: the desk reads the track's exam date first (a date on or after Dec 7 means the December guide, whatever guide was picked before), then the saved preference, then the guide in force today. With the December guide the chips show 1.1, 1.2, 2.1, 2.2 with lesson links (checked in the browser with `?guide=december-2026`). A profile with no date and no preference sees v1.1 until December 7, as the page does.
- **Crossed rack plus a wrong red tab**: the miss note adds the second mistake ("And the empty capsule needed a red tab: it never ran."). The rack and the question are labelled Step 1 and Step 2. Day one opens on Malik's single timeout (asserted).
- **Statelessness** is in Darius's line on every resume item. The "How the counter keeps history" paper states facts only, with no reload rule.
- **Stage 2 badge** reads "What it does now". The resume option's detail no longer carries an access-check phrase.
- **Exam questions per day**: day two now unlocks `resume` with `early` (day three: `ack-unanswered` with `ack-fee-out`), so day two's three questions are q-early, q-loop, q-name, not two picked-up-file items. The resume result line teaches `continue` against `resume` before q-resume appears. The access-check clauses differ between the keys and appear in distractors too.
- **One file per day**: applications are drawn without replacement, and check-tubes asserts it over 2,000 days.
- **Cues** (scratch cue script, all items over 8 days × 120 seeds): steps is 53% odd actor and 55% shortest at most; timeout and split have no negation cue; resume is 19% at most; ack-refused (now the code-against-prompt enforcement choice) is 53% at most. Racks start in asking order on about a third of later-day sets. The slot heads drop the office name, and "Passed" is shown for both address and eligibility on half the sets.
- **Early counter-variant**: on every third stage-1 set (pick % 3 = 2), the office still out is "10 minutes behind today" (its board line shows on every held set). There the right move is "all three now, the slow one marked failed: still running", and holding is wrong. When the office answers in about 10 seconds or within 30 seconds, marking it failed now is wrong (Claude asks again). Because check-missions requires one right route per kind, the slow variant maps the right answer to `hold` and waiting to `plain`. It is stage 1 only and never on a played day. "Always wait" now scores 67%.
- **Ack yes/no**: the missing required check is now address or eligibility 50/50. A single-field rule still scores about 88% across ack-clear, fee-out and unanswered because most of those are sends. That is a base rate, not a wording cue; the code-against-prompt decision lives in ack-refused.
- **Exam bridge**: all 14 items are set outside the permit office, with new tools and numbers. q-workflow has two workflow-framed options. q-pairing's a and d are fixed, and its option c was reworded (zero 12-word overlaps). q-fee is re-tagged 1.2.
- **Room**: RACK/CLAUDE, HOLD/OUTBOX, FILES and CLAUDE/THE COUNTER'S CODE labels are pinned while a result is up. Darius walks to the spike on ack items and to the FILES cabinet on resume items (both seen in the browser). Slots read "SLOT n".
- **Polish**: "Not eligible" is shown in neutral ink. The cost of spend is explained before permit day. The closing line no longer promises "tomorrow" on a practice day.

Not changed: the steps dialog's objective list comes from `city-guide.ts` (December 1.1, 1.2, 2.1, 2.2), which agrees with the chips once the learner is on the December guide.

## Shared edits

Applied here (targeted, this mission's entry only):
- `lib/claude/mission-experiences.ts` `permit-agent`: the arrival no longer describes the retired workbench; Imani's reply ends "The rack at the tube desk shows where each one ended up." (was the tool completions list and request.json); Darius's reply ends "Rosa's own record is in the FILES cabinet." (was "is authorized for me", which gave the resume answer).

For the integrator (not applied):
- Glossary: a plain entry for a bare "400" (HTTP status: the request itself was invalid, so sending it again fails the same way). The desk explains it inline today.
- Kit, optional: a per-pick result text in `HandStory` (say `resultText(item, route, label)`), so a rack the learner partly fixed names the slot that is still crossed in the result line itself. Worked around locally since the browser pass (the pack's `judgeRack`), so this is no longer needed here.
- Kit, optional: `HandStory` placing `custom` above the question, for desks whose picker is the evidence (no longer needed here: the rack is `item.body`).
- Kit: the exam-question form logs "An invalid form control with name='' is not focusable" on Check.
- `lib/claude/curriculum/city-guide.ts` already places permit-agent on Dec 1.1, 1.2, 2.1, 2.2, which this mission now trains; no change needed.
- Kit (`components/missions/talk-hand.tsx`): "A practice day doesn't count toward the schedule" names an unexplained schedule. Suggest "Practice days don't change your review schedule; the next counted day opens tomorrow."
- Kit (`components/missions/plan-layouts.tsx`): the sample fold always says "You haven't met this yet". A per-sample label would let page 4 say "You haven't seen one where only the fee is missing."
- Glossary (`lib/glossary/work/batch-b.ts`, "lookups"): its examples ("a shipment or a part") come from another mission. Suggest "such as an address or a fee".
- City conversation: once a mission is held, "Talk to Darius" still opens the intro. The conversation code has no held state, and a per-mission closing line needs kit support.
