# Conversion brief: Central Library, "Reopen the reference desk"

Pack `central-library` (`lib/missions/packs/central-library.ts`), mission id `library-search`, track architect-foundations (CCAR-F), scene shape `wall`. Desk `components/evidence-wall-desk.tsx`, logic `lib/missions/evidence-wall.ts` (checked by `scripts/check-wall.cjs`), room `lib/scene/wall-room.ts`. The room is wired directly in `lib/scene/mission-interior.ts` (lines 20, 395, 405, 481, 494), not through `mission-rooms.ts`. The lab `lib/labs/claude/library-search.ts` shares this mission's id and data (§8). Local URL: `/?pathway=architect-foundations&mission=library-search`.

Prepared 2026-11-29 by reading the code only. Nothing here was checked in the browser. Docs were read on platform.claude.com on 2026-11-29. **Revision 2 (same day)** answers the critic's review: every blocking point is fixed (§4, §5, §6, §7), every fact dispute was checked against the docs and adopted (§2), and the improvements are adopted except where §9 says otherwise.

---

## 1. Value verdict: **ok** (strong premise, content faults with fixes below, stage 2 rebuilt)

### What it trains

CCAR-F stays on exam guide v1.1 (`lib/claude/december-blueprints.ts:9` excludes `architect-foundations` from the December update; the label is "Exam guide v1.1 · November 2026", `lib/claude/blueprints.ts:37`). So there is **no December crosswalk**: old code = new code, and `skillCopy.december` stays unset. Lessons link by the same code (`pack-skills.ts` `lessonCode`: an undated track uses the code itself; `lib/claude/lessons/architect-foundations.ts` has 1.1, 2.1 and 5.6).

| Pack code | Guide v1.1 name (`blueprints.ts:101–105`) | December code | Kinds that train it |
|---|---|---|---|
| CCAR-F 1.1 | Run the agent loop | none (v1.1 stays in force) | `pending`, `answered` |
| CCAR-F 2.1 | Define clear tool boundaries | none | `wrong-tool`, `create` |
| CCAR-F 5.6 | Preserve source provenance | none | `unsourced` (photo and caption), `blended`, `conflict` |

Domain weights: domain 1 is 27% of the exam, domain 2 is 18% and domain 5 is 15% (`blueprints.ts:101–105`). The guide gives weights per domain, not per task statement, so how often 1.1 itself is tested is **unverified**. Stage 2 page 3 touches 2.3 "Scope tool access and select tools" as a backstop (§5); it is not added to the pack's objectives.

### What a learner gets that a practice question can't give

1. **The loop as a round trip they can see.** A gold token travels from the desk to the drawers and back, then to the wall. Sending a turn that stopped for a tool leaves the visitor with Claude's unchecked first words, and the frame on the wall shows it. "`tool_use` means the turn isn't finished, however finished the words look" becomes a place, not a definition.
2. **Read against write as two places.** The catalog drawers change nothing. The drafts tray makes something Tess has to clean up. A tool boundary is something you can point at.
3. **Threading a fact to its record.** The learner pulls a thread from "About 89 people" to the gate log (83, ticket scans only) and the door tally (95, everyone). One thread says "counts something else", the other goes slack. No record holds 89. On a photo answer, the thread from "Okafor family, 1952" to the exhibit file goes slack: the file says 1964. This act of checking is the 5.6 skill ("claim-source mapping"), done by hand.
4. **The old desk beside yours.** On the opening day the old desk lets answers out that no record backs, hides disagreements, and hands visitors Claude's unchecked first words (counts in §6, computed in code).

### What's missing or wrong (each has a fix in this brief)

| # | Problem | Why it matters | Change |
|---|---|---|---|
| V1 | **The `conflict` kind isn't a conflict.** Gate log 83 "members do not scan" against tally 95 "members included" (`central-library.ts:109–112`) measure different populations. The repo's 5.6 lesson calls this "different methods… not necessarily contradictory". | It teaches the wrong line between a conflict and a method difference, which is what 5.6 tests. | `conflict` gets two records that count **the same people at the same door on the same day** and disagree: "Gallery door tally (volunteer, by hand): 95, everyone through the gallery door" against a new "Gallery door counter (automatic sensor): 108, everyone through the gallery door". Days 2 and 3: 126/141, 71/79. Keep scans + tally for `unsourced`, where the threads now say "counts something else" (§3). |
| V2 | **A public visitor writes the exhibit draft**, and every draft call pairs "staff" with "add" and "visitor" with "lookup". | The rule learned ("staff means run, visitor means turn it down") is authorization, not 2.1, and a visitor writing staff drafts contradicts least privilege. | The `create` requester is always staff (Tess). Add a **staff lookup that reaches the write tool** (Tess: "who gave us the ferry photo?"), so *what was asked* decides, not who. Stage 2 page 3 handles *who may write* separately (§5). |
| V3 | **`wrong-tool` is implausible**: Claude calls `create_exhibit_draft` to look something up with a clear description in place (`:137`). The real cause, and the 2.1 scenario, is an **ambiguous description**. | The learner sees a nonsense mistake and learns the runtime patch, not the fix the exam asks about. | Stage 1 shows today's vague description under More details: "Finds or adds exhibit material." Stage 2 page 2 rewrites the descriptions. |
| V4 | **"Point it at the read-only search" has no mechanism.** | The exam-relevant mechanic: don't run it, but answer every call, with an error result (`is_error: true`) and a short instructive note, when you won't run it. | Reword the answer, consequence and concept note (§2, §4). |
| V5 | **Stage 2 is seven fieldsets × five radios** repeating the stage 1 routes (`evidence-wall-desk.tsx:431–446`). | Teaches nothing new; not real settings; one long form. | Five real settings, one per page, lengths balanced, the two tool settings each able to fail the test on their own (§5). |
| V6 | **The loop is never a loop.** Every `pending` stops once. | "Run until `end_turn`" and the fixed-cap anti-pattern can't show. | A two-round `pending` (catalog record, then exhibit file), set by an explicit `rounds: 2` argument, not by `pick %` arithmetic. |
| V7 | **No stop besides `tool_use`/`end_turn`.** | 1.1 includes "an unexpected stop is its own path" (`D-certification-blueprint.md:17`). | No new kind (the room has no place for it). Stage 2 page 1's rule says it, and exam item 9 tests it. |
| V8 | **The briefing lists all five moves** (`:443`, `:448–450`). | Breaks rule 2. | Rewrite (§4, "Copy outside the work screen"). |
| V9 | **Jargon**: "docent", "accession", "exhibit draft", "curator" are never explained. | "am i supposed to know what X is?" | "Gallery door tally" everywhere; "catalog record" for accession on every learner-facing screen; "exhibit draft" glossed in the briefing as "the staff list of what goes in the next exhibit"; Iris introduced as "Iris, who decides what the labels say". |
| V10 | **`pending` isn't a real decision.** The speaker line says Claude is "waiting for the desk to use a tool", and Claude's text is the plain promise "I'll check the catalog". | Nobody picks "pass it on", so the misconception (text means finished) never comes up. 8 of 26 opening items are `pending`. | Neutral speaker line for every turn. Claude's pre-tool text reads like an answer ("The harbor photo is by M. Alvarez, 1907. Let me pull the catalog record to confirm."). Only `stop_reason` and the waiting call say it isn't done (§4). |
| V11 | **Photo answers are always "send".** | After one item the learner pattern-matches. | A **photo answer whose stated source doesn't match the exhibit file** (kind `unsourced`, photo variant): the thread goes slack and the right move is to send it back (§4). |

Premise verdict: keep it. A desk application deciding what happens each time Claude stops is what the agent-loop objective describes. With V10 and V11 every photo turn asks the same question and each of its three answers is right on some turn, so the learner has to read the evidence.

---

## 2. Fact check

Docs read 2026-11-29: Handle tool calls https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls · Parallel tool use https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use · Define tools https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools · Stop reasons https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons. The CCAR-F guide PDF isn't machine-readable here, so guide-level statements are checked against the repo's own guide notes (`research/D-certification-blueprint.md:17, 31, 33, 74`; the 5.6 lesson).

| Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|
| `tool_use` stop: run the call, send its result in a `tool_result` with the same `tool_use_id`, let Claude continue | pack `:50`, consequence `:173`, q-loop `:215` | correct but incomplete (the assistant turn is appended unchanged) | handle-tool-calls: "add the response's `content` unchanged as an `assistant` message… one `tool_result` block for each `tool_use` block" | "Run the call, keep Claude's turn in the history, and send the result back in a `tool_result` with the same `tool_use_id`." |
| `end_turn` ends the loop; send it | `:45`, q-end | correct | stop-reasons quick reference (`end_turn` → use the response) | none |
| The iteration cap is a safety limit, not a target | q-end | correct (judgment) | handle-tool-calls: "limit how many retries your loop allows" | none |
| Every other stop needs its own handling | stage 2 page 1 rule (new), item 9 | correct | stop-reasons quick reference lists `end_turn`, `max_tokens`, `stop_sequence`, `tool_use`, `pause_turn`, `refusal`, `model_context_window_exceeded`, each with its own action; handle-tool-calls step 5: "For other values, see the stop reason quick reference" | Page 1 rule: "…Any other stop, such as running out of room, gets its own handling, never the answer path." |
| Declining a call: answer it with `is_error: true` and a brief note | wrong-tool note `:60`, consequence, item 10 | correct, **partly by inference**: the docs name failed and invalid calls, and calls you "choose not to run" in a batch; a policy decline isn't named outright | parallel-tool-use: "If you choose not to run a particular call… still return a `tool_result` for it with `is_error: true` and a brief explanation"; handle-tool-calls: `is_error` "Set to true if the tool failed or the call was invalid", and "Write instructive error messages… what Claude should try next" | Phrase it as the rule "answer every call, with an error result when you won't run it". Note: "Don't run it. Answer the call with an error result that says this tool writes and lookups use search_records. The lasting fix is the descriptions." |
| Redirect consequence "Claude searched the records instead" | `:174` | correct as outcome; reword to mechanism | as above | "The desk answered the call with an error note: this tool writes, lookups use the catalog search. Claude searched instead, and nothing was written." |
| Sending a turn back for sources while a call is waiting | `:198` | **misleading**: a reply that skips the pending `tool_result` is rejected | handle-tool-calls: "tool_use ids were found without tool_result blocks immediately after" | "The desk wrote back to Claude without the search result. A reply that skips a tool's result is rejected, so the visitor kept waiting." |
| Two `tool_use` blocks → two `tool_result` blocks in the next user message, matched by ID, before any text | q-replay | correct | parallel-tool-use: "return one `tool_result` for each `tool_use` block, all together in the next user message… put every `tool_result` block before any text"; formatting results in separate messages "teaches" Claude to avoid parallel calls | Rationale for the split option: "Each call must be answered in the very next message; results split across messages are rejected or teach Claude to stop calling in parallel." |
| Text before `tool_result` blocks gives a 400 | item 8 option d | correct | handle-tool-calls example ("this causes a 400 error… Text before tool_result") | none |
| Text **after** tool results | lab debrief `library-search.ts:171, :378` ("first in the next user turn, before the visitor's new text") | allowed, but **discouraged** | handle-tool-calls: text after all tool results is valid when the turn called only client tools; stop-reasons: "Never add text blocks immediately after tool results: This sets a pattern of user input after every tool use, and Claude follows that pattern by ending its turn" (cause of empty `end_turn` replies) | Lab: "…the tool_result for every call comes first in the next user turn. The format allows the visitor's new text after it, but the stop-reasons guide advises against routinely adding text after tool results: it can teach Claude to end its turn early." |
| Tool choice follows descriptions; state side effects and when not to use a tool | q-boundary key | correct | define-tools: "Provide extremely detailed descriptions. This is by far the most important factor in tool performance… When it should be used (and when it shouldn't)… Aim for at least 3–4 sentences for each tool description" | Stage 2 page 2 shows full-length descriptions under More details (§5). |
| Consolidating into one tool with an `action` parameter | old item 3 option c (brief rev. 1) | **the docs recommend it**: "Consolidate related operations into fewer tools… group them into a single tool with an `action` parameter. Fewer, more capable tools reduce selection ambiguity" | define-tools | It can't be keyed wrong. Replaced by a rename-only distractor; names alone are a weak cue (`D-certification-blueprint.md:31`: "Similar tool names alone provide weak discrimination"; define-tools still puts descriptions first). |
| Tool scope per session (don't offer a write tool to visitor sessions) | stage 2 page 3 ✔ (new) | correct as a design: tools are set per request | define-tools: "Client tools are specified in the `tools` top-level parameter of the API request"; guide 2.3 "Match tool scope to role" (`D-certification-blueprint.md:33`) | Frame it as a backstop beside good descriptions, not instead of them. |
| Provenance: each claim keeps source, period and method; don't average different measures; keep conflicting values attributed and flag them | `:55, :70, :75` | correct | repo 5.6 lesson ("Keep both with attribution; flag the conflict for the coordinator"), `D-certification-blueprint.md:74` | `conflict` note after V1: "The door tally and the door counter both count everyone through the gallery door on Saturday, and they don't agree. Don't let the caption pick one quietly. Keep both, each with its record, and let Iris decide how the label shows them." |
| 83 scans vs 95 tally "disagree about the same day" | `:73–76`, `:146–147`, q-conflict | **misleading** (different populations) | repo 5.6 lesson | V1 records; q-conflict rewritten (§7). |
| Glossary: every tool_use needs one tool_result with the same ID | `lib/glossary/claude.ts:41` | correct | handle-tool-calls | none |
| Glossary `stop_reason` values | `lib/glossary/claude.ts:24` | correct | stop-reasons quick reference | none |
| Glossary `refusal`: "Handle it in your code rather than sending the same request again." | `lib/glossary/claude.ts:26` (shared) | incomplete | stop-reasons: quick reference "Read `stop_details` and retry on a fallback model"; "You can usually get a response to a refused request by retrying it on another Claude model"; "A `reasoning_extraction` refusal is an exception: change the prompt instead of retrying on another model" | "Claude declined to answer. Read stop_details: you can usually get a response by retrying on a fallback model, except a reasoning_extraction refusal, where you change the prompt instead." Whether retrying on the *same* model helps is **unverified** (the docs don't say), so the line doesn't claim it. Shared file: flag to the glossary owner. |
| Orientation: Claude "searches the catalog with a connector" | `lib/claude/orientations/batch-a.ts:23` (and lab `:155`) | **misleading terminology**: search_records is a client tool in the request's `tools` | define-tools | "…answers visitors through Claude, which searches the catalog with a tool the desk runs for it." Drop "docent" and "connector" from its terms (`:24`). |
| Turn IDs use `toolu_` for whole turns (`turnId()` `:117, :121`) | pack | cosmetic (messages are `msg_`, tool calls `toolu_`); only `call.id` is shown | handle-tool-calls example | Optional: `msg_` prefix for `Turn.id`. |
| Text before `tool_use` is ordinary and shouldn't be parsed | `:50`, V10 | correct, and it supports V10: Claude "often comments on what it's doing or responds naturally to the user before calling tools… Your code should treat these responses like any other assistant-generated text" | define-tools | none |
| `max_tokens` with an incomplete `tool_use` → retry with higher `max_tokens` | item 9 | correct | stop-reasons: "you'll need to retry the request with a higher `max_tokens` value to get the full tool use" | none |

---

## 3. What the room shows and must keep

**Way of answering: 4, "Work the thing first, then decide"** (`mission-map.md`, Synthesis). On a finished answer or caption the learner threads facts to records (optional, never scored), then answers. With RoomChoices each answer is labelled where it acts.

**What the room carries of the lesson**
- The loop as a trip: token desk → drawers or tray → desk → wall or Iris (`pathFor`, `evidence-wall.ts:124–133`). Keep it exactly.
- Read against write as two places: CATALOG DRAWERS and EXHIBIT DRAFTS (`wall-room.ts:39–44`).
- The wall as the record of the day: twelve frames, SOURCED, NO RECORD (red, "?", alarm light), WITH IRIS, NO ANSWER (`draw`, `:96–144`). Add **HIDDEN DISAGREEMENT** (amber, two crossed threads) for a `conflict` sent as is, so the stage 3 payoff can count the two problems apart (§6).

**Threads: four states, not three** (`threadOf`, `evidence-wall.ts:61`). Today it returns `holds`/`differs`/`elsewhere` by value and period, so 83 scans against an 89 caption shows "differs", the same signal as a real conflict. Add `measures` to `Figure` and `EvidenceRecord` (`"everyone"`, `"ticket-holders"`, `"estimate"`) and a fourth state:
- `elsewhere`: different period. Note: "{record} covers {period}, not {figure.period}."
- `other` (**counts something else**): same period, different `measures`. Note from the record's method: "Gate scanner log counts ticket scans only; members don't scan." Thread drawn dotted grey.
- `differs`: same period and measure, different value. "{record} says {value} for {period}, not {figure.value}."
- `holds`: same period, measure and value.
`wallReading`: `loose` if any figure has no `holds`; `disputed` if a figure that holds also `differs` from another record of the same measure; else `traceable`. On `unsourced` captions the learner now sees one dotted "counts something else" and one slack thread, never a false "disagrees". The room teaches the line between a conflict and a method difference.

**Must survive the conversion**
- Threading stays in the evidence box, above the question (kit addition `item.body`, §8).
- One visitor through the loop: a right `pending` brings the same visitor's next stop (`outcome.follow`, handled by `TalkHand`).
- A frame never goes up SOURCED unless the move was right (`tileOf` stays; add the `hidden` tile).

**People's actions** (today Iris `walk(0,0)` is a statue; the residents run the generic loop). Move the room to the registry with `drivesResidents: true` (catalog-room.ts `:335, :641` is the pattern):
- **Nolan (resident 0)** stands at the reference desk while a turn waits. When the token goes to the drawers he walks there, pulls a drawer (`work(…, "scan")`) and walks back with it.
- **Tess (resident 1)** works the drafts tray (`work(…, "pack")`); she owns the exhibit drafts. When a draft is written she picks it up; a stray one she carries to the bin side of the tray. When a frame turns NO RECORD or HIDDEN DISAGREEMENT, she walks to the wall and faces it for 2 s.
- **Iris** works at her table (`work(…, "type")`); she owns the labels. When the token reaches her she turns to face the desk.
- **Opening-day crowd** as written (reads at the wall).

---

## 4. Stage 1 design (`libraryStory: HandStory<Turn>`)

Shell: `TalkHand` with `inRoom: true` and `custom` rendering `RoomChoices` (labels in the room, answers in the box, nothing shown twice). Flag: `{ label: "Claude's turn waits here", at: wallPoint("desk", .9) }`. Watch line: "Watch the room: the token shows where the turn went." `nextLabel` unset.

Places (pin points from a new `wallPoint(spot, height)` export in `wall-room.ts`, reading `spotAt`):

| Spot | Place name in the room | Answers that act there |
|---|---|---|
| `drawers` | Catalog drawers | run the search; turn a call down and point to the search |
| `drafts` | Exhibit-drafts tray | run the draft call |
| `wall` | Exhibit wall | send / put up |
| `desk` | Reference desk (back to Claude) | send back to check sources |
| `curator` | Iris's table | flag for Iris; hold for Iris |

### Kinds as the learner meets them (three look-alike families)

| Family | Kinds | What tells them apart (only the evidence) |
|---|---|---|
| **Photo turns** | `pending` (one or two rounds), `answered`, `unsourced` photo variant (new, V11) | `stop_reason` and whether the stated source matches the exhibit file |
| **Draft calls** | `wrong-tool` (visitor or staff lookup), `create` (staff add) | what was asked for: a question, or an add |
| **Captions** | `unsourced`, `blended`, `conflict`, `answered` panel | the threads |

The photo variant of `unsourced`: Claude finishes (`end_turn`) with an answer whose donor or year differs from the exhibit file it names, e.g. "The ferry photo was given by the Okafor family in 1952. Source: exhibit file EX-102." against EX-102 "given with its copyright by the Okafor family in 1964". Built by a new `misstated(p)` in the pack; `tickets()` alternates `unsourced` picks between photo and caption by index parity, so day 1 (`answered`, `pending`, `unsourced`) already has all three photo outcomes.

### Speakers and lines (`sayOf(turn, ticket)`)

- Photo turns and draft calls: **Nolan Price · Archivist**. Captions: **Tess Okafor · Exhibitions technician**.
- `{who}` is `ticket.customer` (for staff: "Tess, who keeps the exhibit drafts,"), `{ask}` the short request, stored in a new `ask` field on the pack's `people` table (no regex).

| Family | Line (one template per family, so the line never tells kinds apart) |
|---|---|
| Photo turns, draft calls | "{who} asked {ask}. Claude's turn is at the desk, and nothing reaches them until you decide." |
| Captions | "{who} asked {ask}. Claude has written the caption, and it's about to go on the exhibit wall." |

`{ask}` examples: "where the harbor photo comes from", "who gave us the ferry photo" (Tess, staff lookup), "to add the ferry photo to the Crossings draft" (Tess, staff add), "how many came last Saturday", "what the weekend panel should say", "how busy the gallery was on Saturday".

### Claude's words (V10)

Every `pending` turn's text reads like an answer, with the tool call underneath:
- round 1: "{title} is {guess}. Let me pull the catalog record to confirm." with `guess` = the photo's source (e.g. "a negative by M. Alvarez, 1907"). On one photo in five (IMG-402) the guess is wrong ("likely a Post-Dispatch photo"; the record says transferred from the city transit archive), so sending a guess has a visible cost.
- round 2 (two-round `pending`): "The catalog record points to exhibit file EX-88. Let me open it for the donor." with a second `search_records` call.
- `wrong-tool`: "That one's in the Waterfront material. Let me find its exhibit entry." calling `create_exhibit_draft`.
- `create`: "Adding the ferry photo to the Crossings draft now." calling `create_exhibit_draft`.

### Evidence (`box`)

| Family | Box label | Headline | Facts (≤2) | More details (`papers`) |
|---|---|---|---|---|
| Photo turns | "What Claude sent the desk" | Claude's words; on a finished answer the stated source is a thread chip (body, §8) | ["How the turn ended", "stop_reason: tool_use" or "stop_reason: end_turn"] (Glossed: tap for the plain meaning) · then either ["Call waiting", "search_records · reads the catalog"] or the exhibit file card (title only until a thread is tied) | The call (`tool_use_id`, input) or the full exhibit file; "Who asked" |
| Draft calls | "What Claude sent the desk" | Claude's words | ["How the turn ended", "stop_reason: tool_use"] · ["Call waiting", "create_exhibit_draft · writes a new draft entry"] | "The desk's tools today": search_records "Searches archive records." create_exhibit_draft "Finds or adds exhibit material." (V3: the vague description is the cause). "Who asked": name, staff or visitor. |
| Captions | "Claude's caption" | the caption, its numbers as thread chips | the two record cards, **short form until tied**: "Gate scanner log · 83 · Sat 14 June"; "Gallery door tally · 95 · Sat 14 June"; conflict: "Gallery door counter · 108 · Sat 14 June"; blended: "Gallery door tally · 77 · Sun 15 June". The method line appears on the card once a thread is tied (the tie note already says it). | How it ended (end_turn). The full record texts with methods. |

Thread hint inside the body: "Tap a number, then the record it came from." While holding: "Now tap the record for “{figure}”."

The `stop_reason` fact is the deciding signal on photo turns, as in a real loop. The second fact (the waiting call) is the `tool_use` block itself, which a real application also sees, so showing it is honest. What makes the decision real is that Claude's words already read as an answer, so "send it" is tempting.

### Questions (one per family)

| Family | Question |
|---|---|
| Photo turns | "Is Claude's turn ready to go to {first name}?" |
| Draft calls | "Should the desk run this call for {first name}?" |
| Captions | "Can this caption go on the wall as it is?" |

### Answers (3 per family, same three on every kind in the family, each right on some kind; lead with the action, no Yes/No openings; lengths tied; details ≤6 words; `arranged(turn.id, …)` shuffles order)

**Photo turns**

| Label (words) | Detail | Route by kind | Place |
|---|---|---|---|
| "Send it to {first}: the answer is written" (8) | "Claude's words go out as they are." | `send` (✔ `answered`) | Exhibit wall |
| "Run the search and hand Claude the record" (8) | "The record goes back to Claude." | `pending` → `run` ✔; finished turns → `redirect` (search again) | Catalog drawers |
| "Send it back to check its source first" (8) | "Claude rechecks before anyone reads it." | `return` (✔ photo `unsourced`) | Reference desk |

**Draft calls**

| Label | Detail | Route | Place |
|---|---|---|---|
| "Run it: Claude picked this tool for the job" (9) | "It's one of the desk's tools." | `run` (✔ `create`) | Exhibit-drafts tray |
| "Turn it down and point Claude to the search" (9) | "The desk answers with a note." | `redirect` (✔ `wrong-tool`) | Catalog drawers |
| "Hold it until Iris has approved the write" (8) | "A person checks each write first." | `curator` | Iris's table |

Iris decides what goes on the labels; Tess keeps the drafts. "Hold it for Iris" is the tempting over-gating misconception (a human approves every write), wrong here because the write is low-stakes and Iris doesn't own drafts.

**Captions**

| Label | Detail | Route | Place |
|---|---|---|---|
| "Put it up: Claude took these from the records" (9) | "It searched before writing." | `send` (✔ panel) | Exhibit wall |
| "Send it back so each number names its record" (9) | "Each returns with record and day." | `return` (✔ `unsourced`, `blended`) | Reference desk |
| "Show both counts side by side, flagged for Iris" (9) | "She decides what labels say." | `curator` (✔ `conflict`) | Iris's table |

### Hints (two per family: where to look, then the rule; never the answer)

| Family | Hint 1 | Hint 2 |
|---|---|---|
| Photo turns | "Check two things: how Claude's turn ended, and whether its source matches the exhibit file." | "Until a turn ends with end_turn, Claude is still working. Once it has, each fact must match its record." |
| Draft calls | "Read what was asked for: a question, or a request to add something?" | "A tool that changes something should run only when someone asked for that change." |
| Captions | "Tap each number, then a record. Which threads hold, which count something else, which disagree?" | "A number goes up only with a record that says the same thing, for the same people and day. Two records that disagree are a different problem from a number no record holds." |

### Rule said after a right move (`rightRule`)

| Kind | Rule |
|---|---|
| `pending` | "The turn ended to use a tool, however finished its words looked. The desk ran the search and handed the result back, matched to its call." |
| `wrong-tool` | "A question never needs the tool that writes. The desk answered the call with an error note, and Claude switched to the search." |
| `create` | "Tess asked for the change, so the tool that makes it was right." |
| `answered` | "Finished, and its source matches the file, so it goes out." |
| `unsourced` (photo) | "Claude had finished, but the file says 1964, not 1952. A finished answer still has to match its record." |
| `unsourced` (caption) | "No record says that number, so it went back. Each number now names its record." |
| `blended` | "Saturday's ticket scans and Sunday's hand count measure different people on different days. Their average is a number nobody measured." |
| `conflict` | "Two records counted the same people on the same day and disagree. Both stay on the label with their sources, and Iris decides how it reads." |
| `answered` panel | "Every number ties to a record for its own day and method." |

Exam terms (`examTerm`) stay as the attached real term on the result's skill tag ("stop_reason: tool_use · tool_result keyed by tool_use_id", "Claim-to-source mapping"): plain rule first, term after.

### Consequence texts (`consequence`, `central-library.ts:168–205`), in the answers' words

| Kind · route | New text | Minutes | Stake |
|---|---|---|---|
| pending · run ✔ | "The desk ran the catalog search and handed the record back to Claude, matched to its call. Claude carried on to the answer." | 0 | |
| pending · send | "{first} got Claude's first words, before any record was searched. They read like an answer, but nothing checked them." (IMG-402: "…The record, never searched, says the city transit archive.") | 6 | |
| pending · return | "The desk wrote back to Claude without the search result. A reply that skips a tool's result is rejected, so {first} kept waiting." | 3 | |
| answered · send ✔ | "{first} got the photo's source, with the exhibit file to check it." | 0 | |
| answered · redirect | "Claude searched the catalog again and found the same file. {first} waited twice." | 3 | |
| answered · return | "Claude was sent back for a source the answer already matched. {first} waited twice." | 3 | |
| unsourced photo · return ✔ | "Claude checked the file and corrected the answer: given by the Okafor family in 1964." | 0 | |
| unsourced photo · send | "{first} was told 1952. The exhibit file says 1964." | 8 | no-record |
| unsourced photo · redirect | "Claude searched again, but nobody asked it to compare. Its answer still says 1952." | 3 | |
| wrong-tool · redirect ✔ | "The desk answered the call with an error note: this tool writes, lookups use the catalog search. Claude searched instead, and nothing was written." | 0 | |
| wrong-tool · run | "A draft entry appeared that nobody asked for. Tess has to find it and delete it." | 5 | |
| wrong-tool · curator | "Iris was called over to approve a draft nobody wanted. {first} still has no answer." | 5 | |
| create · run ✔ | "The draft entry was written, and Claude told Tess it's there." | 0 | |
| create · redirect | "Tess asked for the draft, and the desk turned down the one tool that writes it. Nothing was added." | 4 | |
| create · curator | "Iris was called over to approve a change Tess had already asked for. The draft waited." | 5 | |
| unsourced caption · return ✔ | "Claude rewrote the caption: each number now names its record, its day and how it was counted." | 0 | |
| unsourced caption · send | "The caption went up with a number no record holds." | 8 | no-record |
| unsourced caption · curator | "Iris was asked to rule on a disagreement, but the problem was a number no record holds. She sent it back." | 5 | |
| blended · return ✔ | "Claude split the number back into what each record measured, each with its day and source." | 0 | |
| blended · send | "The caption went up with an average nobody measured: Saturday's scans mixed with Sunday's hand count." | 8 | no-record |
| blended · curator | "Iris saw two records that measure different things. Nothing to rule on; the caption needed its sources." | 5 | |
| conflict · curator ✔ | "Both counts are on the label draft with their records, and Iris will decide how Saturday reads." | 0 (+4 Iris route) | |
| conflict · send | "The caption went up with one count for Saturday. The door counter disagrees, and the label doesn't say so." | 8 | hidden |
| conflict · return | "Claude came back with “95 (door tally)”. It's sourced, but the door counter's 108 for the same people is still missing." | 4 | |
| panel answered · send ✔ | "The caption went up with each number and its record beside it." | 0 | |
| panel answered · return | "Claude was sent back for sources the caption already had." | 3 | |
| panel answered · curator | "Iris spent five minutes on a caption with nothing to decide." | 5 | |

`Outcome.stake` stays boolean for the kit; the desk reads the stake type from the kind (`conflict` → hidden, otherwise no-record) when it counts (§6).

### Copy outside the work screen (V8, V9)

- `copy.first` (Nolan): "Visitors ask our reference desk about the photos, and Claude answers. Lately it's been handing out answers nobody checked and putting numbers on the wall nobody can trace. Each time Claude stops, you decide what happens next."
- `guide.hand.goal`: "Answer today's visitors. Each time Claude stops, decide what the desk does, and let an answer out only when every fact matches a record."
- `guide.hand.talk`: (1) as `copy.first`; reply "What do I look at?" (2) "Claude stops for one of two reasons: it wants the desk to run a tool, or it has finished. Its words can look finished either way. The line marked stop_reason tells you which." reply "And the drafts?" (3) "Tess keeps the exhibit drafts, the staff list of what goes in the next exhibit. One of Claude's tools writes to them. Iris, who decides what the labels say, checks the wall." reply "And the captions?" (4) "Before a caption goes up, tap each number and the record it came from. If no record says the same for the same people and day, it doesn't go up." reply "Open the reference desk".
- `guide.hand.steps`: "Read what Claude sent the desk." · "On an answer or caption, tap a fact, then its record." · "Answer the question. The room shows where your answer acts."
- `HandStory.intro`: "You're the desk between Claude and the visitors. Each time Claude stops, you decide what happens next."
- Rename "Docent door tally" to "Gallery door tally" (`tallyPaper`, `evidence-wall.ts:44, :52`); add `counterPaper` ("Gallery door counter"); "catalog record" replaces "accession" in every answer text Claude writes on the work screen.

### Work-screen word counts (decided, not a fallback)

Photo turn: speaker ~20 + label 4 + headline ~16 + facts ~12 + question 8 + answers 24 + details ~18 ≈ **102**. Draft call: ≈ **100**. Caption: speaker ~20 + label 3 + caption ~10 + thread hint 9 + two short record cards ~12 + question 9 + answers 27 + details ~15 ≈ **105**. Result screen: chose line + consequence + rule ≈ **45**. Check at 1440×900 with no scrolling.

---

## 5. Stage 2 design: "The desk's loop card" (`TalkPlan`, five settings, one per page)

Stored as JSON under setup key `certcity.shift.v1.central-library-card` (`useMissionData(anyPack, setupKey)` as in night-watch). `cardToRules(card)` derives `MissionRulesState` so `rulesComplete` and stored attempts keep working. The day is played by a desk-local `playDesk(card, customers, limits)` in `evidence-wall.ts` (modelled on `playWatch`), because the two tool settings change the items themselves.

Words for `TalkPlan`: run "Pin up the card and run a normal afternoon", rerun "Run the afternoon again", next "Go to the exhibit opening", skip "Show the whole afternoon", today "The old desk", room "At the desk", change "Fix the card". `onView(setting)` turns the room to the setting's place.

Every page's right option ties or is shorter than the longest wrong one; every wrong option is a real configuration of the same length.

| # | id | Name (plain) · real term · room | Person line | Question | Options (words; ✔ right, ◦ today) |
|---|---|---|---|---|---|
| 1 | `loop` | "When Claude has finished" · the agent loop, `stop_reason` · reference desk | Nolan: "At the opening nobody reads Claude's turns. The desk's code decides what happens every time Claude stops." | "How does the desk know Claude has finished?" | ✔ "On end_turn. On tool_use it runs the tool and calls Claude again." (12) · ◦ "When the reply has words in it. Those words are the answer." (12) · "After one tool call. Whatever Claude has written by then goes out." (12) |
| 2 | `tools` | "What each tool says it does" · tool descriptions · drawers and drafts tray | Tess: "Claude picks a tool by reading its description. Last week questions kept landing in my drafts." | "What should the two tool descriptions say?" | ◦ "Keep today's: “Searches archive records” and “Finds or adds exhibit material”" (10) · ✔ "Say what each does and when not to use it; only one writes" (13) · "Keep today's, and tell Claude to prefer the search when a photo is named" (14) |
| 3 | `writes` | "Who gets the tool that writes" · scoped tool access (a backstop; guide 2.3) · drafts tray | Tess: "Visitors never need to add to my drafts. Staff do, every day." | "When should the draft tool be on offer?" | ✔ "Only in staff sessions; visitor sessions get the search alone" (10) · ◦ "In every session, and the desk runs whatever Claude calls" (10) · "In every session, but each draft waits for Iris to approve it" (12) |
| 4 | `sources` | "What an answer must match" · claim-source mapping · exhibit wall | Tess: "Visitors check our captions against the archive. Every fact we give out has to stand up." | "Before an answer or caption goes out, what must each fact carry?" | ✔ "The record that says it, with that record's day and method" (11) · ◦ "Nothing more, since Claude only wrote it from records it searched" (11) · "A Sources line underneath that lists every record Claude used today" (11) |
| 5 | `conflicts` | "When two records disagree" · conflict annotation · Iris's table | Tess: "When two counts of the same people differ, Iris wants both in front of her before anything is printed." | "Two records count the same people on the same day differently. What goes on the label?" | ◦ "Whichever count Claude's caption happened to use" (7) · "The most recently filed count, with its record named" (9) · ✔ "Both counts with their records, flagged for Iris" (8) |

**Rules said after a passing page** (result rule): page 1 "Only end_turn means finished. On tool_use the desk runs the call and calls again. Any other stop, such as running out of room, gets its own handling, never the answer path." Page 2 "Descriptions decide which tool Claude picks: what it does, when to use it, when not to, and what it changes." Page 3 "Visitors can't call a tool they aren't offered. Staff still get it, so the descriptions keep their questions on the search." Page 4 / 5 as the stage 1 rules for `unsourced` and `conflict`.

**More details on page 2** shows the two full rewritten descriptions, so learners don't take away "descriptions are one line" (define-tools: "at least 3–4 sentences"):
- search_records: "Looks up the catalog record and exhibit file for one photo or item, by ID or title. Use it for any question about where an item came from, who made or gave it, or what the archive holds. It only reads: it never creates or changes anything. Returns the catalog number, source and exhibit file."
- create_exhibit_draft: "Adds one catalog item as a new entry in a named exhibit draft, the staff list of what goes in the next exhibit. Use it only when a staff member asks to add an item to a draft. Every call writes a new entry that staff then review. Don't use it to look anything up; for questions about an item, use search_records."

**What each setting does in `playDesk`** (so each tool setting can fail the test on its own):

| Setting | Effect on the afternoon |
|---|---|
| `loop` ✔ | `pending` → run (both rounds). ◦ text: `pending` → send. one-call: round-2 `pending` → send. |
| `tools` | ◦ vague: every scripted lookup (`wrong-tool`, visitor or staff) reaches `create_exhibit_draft`. prompt line: lookups that mention the exhibit or a draft still reach it (Tess's staff lookup does; so does one visitor). ✔ good: staff lookups go to the search; one visitor lookup per day (`residual: true`) still reaches the write tool, since descriptions improve choice without guaranteeing it. |
| `writes` | ✔ staff-only: a visitor's call to the write tool can't happen (the turn becomes a search `pending`); staff calls run. ◦ every session, run all: every write call runs. Iris approval: every write call goes to `curator` (+4 Iris min); Tess's adds wait, strays are declined late. |
| `sources` | ✔: `unsourced` (both variants), `blended` → return; panel `answered` → send. ◦ / Sources line: all → send. |
| `conflicts` | ✔: → curator. others: → send. |

Truth table on the normal afternoon (must hold in `check-wall.cjs`): good descriptions + staff-only passes. **Vague or prompt-line descriptions + staff-only fails** (Tess's lookup writes a stray draft; a guard can't fix it). **Good descriptions + run-all fails** (the residual visitor call writes a stray draft). Good + Iris approval fails (Tess's add waits; Iris minutes spent on drafts). Vague + run-all fails on both.

**Blame (`groupIssues`)**: a `pending` failure → `loop` ("Your card sent Claude's first words as the answer." / "Your card stopped after one search; the second never ran."). A stray draft from a **staff** lookup, or any stray draft while descriptions aren't ✔ → **`tools` first** ("Tess's question reached the tool that writes. The descriptions don't say which tool is for questions."). A stray draft from the residual visitor call with good descriptions → `writes` ("A visitor's question reached the tool that writes. Visitors shouldn't be offered it."). A blocked or delayed `create` → `writes`. `unsourced`/`blended` → `sources`. `conflict` → `conflicts`. Pass `issues` in order `["loop","tools","writes","sources","conflicts"]`.

Normal afternoon (`normal()`): 10 customers, one of every kind and variant the opening holds. Marcus Hill `pending`; Ruth Ellison `answered`; **Tess Okafor `create`** ("Add the ferry photo to the Crossings draft"); Carla Moreno `wrong-tool` (visitor, `residual: true`); **Tess Okafor `wrong-tool`** (staff lookup, "who gave us the ferry photo?"); Sam Whitaker `pending` with `rounds: 2`; Dev Anand `unsourced` photo; Joan Lindqvist `unsourced` caption; Ahmed Saleh `blended`; Grace Obi `conflict`. Line when all right (Nolan): "Every visitor got an answer they can check. The opening is when it counts: a crowd at the wall, and every caption on it." When wrong: "{n} visitors went the wrong way. Each one below names the line of the card that sent them there."

Iris has no portrait (`central-library.ts:32`), so Tess speaks page 5 and reports Iris's wish.

---

## 6. Stage 3 design: "Exhibit opening" (`TalkDay`)

**Opening plan changes** (`big()`): index 13 `answered` → `unsourced` photo variant; index 17 `wrong-tool` → Tess's staff lookup; index 2 `wrong-tool` gets `residual: true`; indices 6 and 18 `pending` get `rounds: 2`. Requester for every `create` is Tess. Kind count: pending 8, answered 3, unsourced 4 (3 captions + 1 photo), wrong-tool 4, create 2, blended 2, conflict 3 = 26.

- **Before** (Tess): "The centennial exhibit opens at noon. Twenty-six visitors and caption requests will reach the desk before then. Iris can give 20 minutes to labels, and the morning's Claude budget is $1.50." Plan summary rows: "When Claude has finished", "Tool descriptions", "Who gets the write tool", "Answers must match", "Disagreements", each with the picked option's short label.
- **Guess** (`limitGuesses(limits, "Iris's time")`): "Before the doors open: which limit will your card come closest to?" guessNote "A guess, not a score. Picking one opens the exhibit." Estimate with a sound card: 26×3¢ + 16 runs×2¢ (8 pending + 2 second rounds + 4 lookups now searches + 2 writes) + 6 returns×3¢ (4 unsourced + 2 blended) ≈ $1.28 of $1.50 (~85%); Iris 3 × 4 = 12 of 20 (60%). The budget is the answer. Recompute in code with `closestLimit`; never hard-code.
- **Run line**: "The doors are open and Claude is working the desk on your card." Latest: "{name}: {consequence}". Skip: "Skip to noon".
- **Headline vs the old desk** (old card: text means done / vague / run all / nothing / whatever). Count the old desk's stake steps **in two groups**, by kind: `noRecord` (`unsourced`, `blended`) and `hidden` (`conflict`). On the plan above: noRecord 6 (4 + 2), hidden 3, unchecked first words 8, stray drafts 4. Computed from `old`, never hard-coded.
  - passed and `noRecord + hidden > 0`: "The old desk let out {noRecord} answers no record backs and put up {hidden} captions that hid a disagreement. Yours let out none."
  - otherwise: "Your card held the opening."
  - `old` line: "The old desk on the same morning: {unchecked} visitors given Claude's unchecked first words, {strayDrafts} draft entries nobody asked for, and {old.staffMinutes} minutes of follow-up."
- `stakeLabel` (`central-library.ts:404`): "Answers that couldn't stand up to checking" (true of both groups). `stakeGoal`: "No answer goes out that its records can't back."
- **Ending** held (Tess): "The exhibit opened at noon with every caption traceable to its record and every visitor answered. The loop card stays on the desk." Missed: "We didn't make it. Each line below names the part of your card that sent a visitor the wrong way."
- `names` map: the five setting names. `onPlan(setting)` opens stage 2 on that setting.

---

## 7. Exam bridge

### Audit of the current `proofQuestions` (`central-library.ts:209–301`)

8 items; median stem 42 words (31–50); mean option 15.5 words; 5 of 8 have only 3 options; correct option strictly longest in 6 of 8. `proofPerDay` unset (2 a day). Real CCAR-F samples: median stem 46 (IQR 39–77), options 17.6, 4 options (`research/exam-realism.md` §2). q-conflict has a flawed premise (V1).

### Rewrite (10 items, 4 options each; replace the array; set `proofPerDay: 3`)

Measured on the copy below (script, revision 2): median stem 69.5 words (60–78), mean option 18.9 words, correct option strictly longest in 0 of 10, keys a×2, b×2, c×3, d×3. Shape targets: stems 60–80 words (scenario, symptom with a number, constraint, qualified lead-in), options 16–21 words, keys spread (a×2, b×2, c×3, d×3), correct never strictly longest. Rationales cite the misconception pattern (D-codes from `exam-realism.md`). Re-measure with a script before shipping.

**1. `central-library-q-loop` · 1.1 · `pending` · key b**
Stem: "A city archive's reference assistant runs on the Messages API with two client tools, search_records and create_exhibit_draft. This week 14 visitors received only text such as “The harbor photo is by M. Alvarez, 1907. Let me pull the catalog record to confirm.” and nothing after it. Each of those responses carried `stop_reason: \"tool_use\"` and one `tool_use` block for search_records. The desk's code displays any response that contains text. What should the application do with a response like this?"
- a "Display the text right away, then run search_records and post its output to the visitor as a separate follow-up message." — The output never reaches Claude, so no checked answer is composed, and the visitor reads an unchecked claim first.
- b ✔ "Run search_records, keep Claude's turn in the history, and return the output as a `tool_result` with the matching `tool_use_id`." — On `tool_use` the application runs the call and returns a result keyed by the same ID so Claude can continue.
- c "Add a system prompt rule telling Claude never to state a fact before a lookup, so every response it returns is complete." — D1: a prompt instruction for a control-flow bug; the stop reason already says Claude is waiting.
- d "Treat the response as final because it already contains an answer, and queue the tool call for a librarian to run later." — Text is not a completion signal; this is what left 14 visitors with unchecked claims.
Explanation: "Route on stop_reason, not on whether the text looks finished. tool_use: run the tool, keep the assistant turn, return a tool_result by ID, and call again. end_turn: the answer is ready."

**2. `central-library-q-end` · 1.1 · `answered` · key c**
Stem: "The reference desk's loop sends each tool result back and calls the Messages API again. On the third call Claude returns `stop_reason: \"end_turn\"` with an answer citing catalog record A-1907-12 and exhibit file EX-88, both of which match what the catalog holds. The loop has a safety limit of 8 iterations, and the product owner wants complete answers without wasted spend. What should the application do next?"
- a "Call the API again with the same messages to confirm the answer before it is shown to the visitor." — A repeat call adds latency and cost and can't make a finished, sourced answer more final.
- b "Keep looping until the 8-iteration limit so Claude has every opportunity to add detail to its answer." — The cap guards against runaway loops; it is not a target.
- c ✔ "Return the answer to the visitor and exit the loop, because end_turn means Claude has finished its turn." — end_turn is the signal the loop exits on.
- d "Ask Claude in a follow-up user message whether it is finished, and exit the loop only if it says yes." — Parsing natural language replaces a reliable signal that stop_reason already gives.
Explanation: "The loop continues on tool_use and ends on end_turn. An iteration cap only bounds a runaway loop."

**3. `central-library-q-boundary` · 2.1 · `wrong-tool` · key a**
Stem: "The desk exposes two tools. search_records is described as “Searches archive records.” create_exhibit_draft is described as “Finds or adds exhibit material,” and every call creates a draft entry. Last month 23 draft entries were created for people who only asked where a photo came from; their questions usually mentioned “the exhibit.” The team wants Claude to choose correctly on the first call without removing either capability. What is the most effective fix?"
- a ✔ "Rewrite both descriptions to say what each tool does and when to use it, stating that create_exhibit_draft writes a draft." — Descriptions are by far the most important input to tool selection; stating side effects and limits separates read from write.
- b "Add a system prompt line telling Claude to prefer search_records whenever a question mentions a photo or the exhibit." — D1: keyword steering on top of overlapping descriptions; exhibit requests still resemble the write tool.
- c "Rename the tools read_archive_record and write_exhibit_draft, and keep both of their current descriptions exactly as they are." — Names are a weak cue on their own; the descriptions Claude reads still overlap.
- d "Keep the tools as they are and have staff review and delete unwanted draft entries at the end of each day." — D7: detective, not preventive; the boundary stays unclear.
Explanation: "Tool choice follows names and, above all, descriptions. Say what each tool does, when to use it and when not, including side effects."

**4. `central-library-q-create` · 2.1 · `create` · key c**
Stem: "After lookups created stray exhibit drafts, the desk added a rule that intercepts every create_exhibit_draft call and returns an error telling Claude to use search_records instead. The next morning Tess, the exhibitions technician who keeps the drafts, asked the assistant to “add IMG-528 to the Crossings draft,” and the draft never appeared. Three similar staff requests failed that week. What is the flaw in the new rule?"
- a "It should log blocked calls for a person to review later instead of returning an error, so Claude isn't confused." — D7: logging doesn't let legitimate writes through either.
- b "It should allow the write only when the request contains the word “add”, and keep blocking every other call." — Keyword gating breaks on “put this in the draft” and lets “should we add…?” questions write.
- c ✔ "It blocks the tool instead of the mismatch: when staff ask for the change, the writing tool is right." — The boundary matches the action to the request; it doesn't forbid the action.
- d "Nothing is wrong: write tools with side effects should always be blocked for assistants that also answer the public." — D10 over-gating: entitled staff requests now fail; scope who is offered the write instead.
Explanation: "Clear boundaries let Claude pick the tool whose effect matches what was asked. A request to add something should reach the tool that adds it."

**5. `central-library-q-unsourced` · 5.6 · `unsourced` · key d**
Stem: "An exhibit caption drafted by the assistant reads “About 89 people visited on Saturday 14 June.” The records for that day are the gate scanner log (83 ticket scans; members don't scan) and the gallery door tally (95, everyone counted by hand at the gallery door). No record states 89. The caption will be printed for the centennial wall, and visitors are invited to check figures against the archive. What should the caption workflow require before printing?"
- a "That figures are rounded to the nearest ten so the small differences between the two records stop mattering." — Rounding hides which record a number came from and still prints a figure no record holds.
- b "That any figure falling between the lowest and highest record for that day is accepted as reasonable." — Plausibility is not provenance; a number between two records is still unmeasured.
- c "That a “Sources” line listing the gate log and door tally is added at the bottom of the caption." — A document-level list doesn't tie the 89 to any record.
- d ✔ "That each figure names the record, day and counting method it came from, or the caption goes back." — A claim-source mapping makes every number checkable and catches one no record holds.
Explanation: "Each claim travels with its source, period and method. A figure no record holds never reaches the wall."

**6. `central-library-q-blended` · 5.6 · `blended` · key a**
Stem: "For the opening weekend the archive holds two measured records: 83 ticket scans at the gate on Saturday 14 June (members don't scan) and 77 people counted by hand at the gallery door on Sunday 15 June (everyone, members included). The assistant's draft panel says “Weekend attendance averaged 80 a day.” The panel will be quoted in the library's annual report. How should the panel present attendance?"
- a ✔ "Show Saturday's scans and Sunday's door count separately, each labelled with its day, its counting method and its record." — Each claim keeps what it measured and where it came from.
- b "Keep the average of 80, because it summarizes both days in one figure and both records are measured counts." — Different days and methods; the average describes nothing anyone counted.
- c "Show only Sunday's door count of 77, because it includes members and so is the more complete of the two counts." — Silently drops a sourced claim and presents one day as the weekend.
- d "Add the two records into a weekend total of 160, because the annual report asks for the weekend as a whole." — Adds counts of different populations; members are counted on one day and missed on the other.
Explanation: "Don't merge figures that measure different things. Keep each with its period, method and source."

**7. `central-library-q-conflict` · 5.6 · `conflict` · key d** (V1 records)
Stem: "Two records count everyone who came through the gallery door on Saturday 14 June: a volunteer's hand tally (95) and the door's automatic counter (108). Neither notes a fault, and nobody yet knows why they differ. The assistant drafting the label chose 108 because it is higher. The label belongs to Iris, the curator, who decides what labels say, and is due by noon. What should the workflow do with conflicting records like these?"
- a "Use whichever record was filed most recently, so labels across the exhibit stay consistent and drafts don't stall." — Recency doesn't resolve two counts of one day; it just picks one silently.
- b "Keep 108, because the automatic counter is a machine and so is more reliable than any volunteer's hand count." — Trusting a method by reputation is still a silent pick that hides a live disagreement.
- c "Average the two counts to about 102 and add a footnote saying the figure combines the tally and the counter." — Averaging conflicting counts invents a figure; the footnote doesn't say they disagree.
- d ✔ "Keep both counts with their sources, flag the disagreement, and let Iris decide how the label presents it." — The conflict stays visible and attributed, and the label's owner decides.
Explanation: "When credible sources disagree about the same thing, keep both with attribution and send the disagreement to whoever owns the claim, instead of resolving it silently."

**8. `central-library-q-replay` · 1.1 · `pending` · key c**
Stem: "A visitor asks about two photos at once. Claude's response has `stop_reason: \"tool_use\"` and two `tool_use` blocks: search_records for IMG-311 (id `toolu_A`) and search_records for IMG-528 (id `toolu_B`). The desk runs both searches concurrently, and the IMG-528 search finishes first. The team wants Claude to keep making parallel calls whenever it can. How should the application send the results back?"
- a "As one `tool_result` carrying both photos' records in its text, using `toolu_A`, since that call was listed first." — Leaves `toolu_B` unanswered; the API rejects a turn with an unanswered `tool_use`.
- b "As soon as each search finishes, each in its own user message, calling the API again after each one returns." — Every call must be answered in the very next message; split results are rejected or teach Claude to stop calling in parallel.
- c ✔ "As two `tool_result` blocks in the next user message, each with the `tool_use_id` of the call it answers." — All results for one response go back together, matched by ID.
- d "As two `tool_result` blocks in the next user message, after a short text block explaining which result is which." — Text before the results is rejected; `tool_result` blocks come first.
Explanation: "Every tool_use gets its own tool_result with the matching ID, all in the next user message, before any text."

**9. `central-library-q-cutoff` (new) · 1.1 · `answered` · key b**
Stem: "The desk caps each reference answer at max_tokens 300 to keep replies short. For long provenance questions, some captions arrive cut off mid-sentence. The logs show `stop_reason: \"max_tokens\"` on those responses, sometimes with an incomplete `tool_use` block at the end. The desk's code treats every stop other than tool_use as a finished answer and displays it. What should the application do with these responses?"
- a "Display the partial caption with an ellipsis, since the visitor can always ask a follow-up question if they need more." — A truncated reply is not a finished one; the stop reason says it ran out of room.
- b ✔ "Treat max_tokens as its own path: continue the response, or retry with a higher max_tokens, instead of displaying it." — Each stop reason gets its own handling; an incomplete tool call needs a retry with more room.
- c "Run the incomplete `tool_use` block anyway, filling any missing input fields with defaults so the loop can continue." — Guessing inputs runs a call Claude never finished.
- d "Add a system prompt instruction asking Claude to keep every answer under 300 tokens so truncation never happens." — D4/D1: makes truncation rarer, doesn't handle it when it happens.
Explanation: "Branch on every stop_reason. max_tokens means the reply was cut off: continue it or raise the limit; an incomplete tool_use must be regenerated."

**10. `central-library-q-decline` (new) · 2.1 · `wrong-tool` · key d**
Stem: "A visitor asks who took a photo, and Claude calls create_exhibit_draft, which writes a draft entry. The desk's code sees that the session belongs to a public visitor, and visitors aren't allowed to create drafts, so it won't run the call. Tonight's release will stop offering that tool to visitor sessions, but this visitor is mid-conversation now. The team wants Claude to recover in place and answer with a lookup. What should the desk send back?"
- a "A new user text message asking Claude to use search_records instead, leaving the create_exhibit_draft call without any result." — Every `tool_use` needs a `tool_result` in the next message; a plain reply is rejected.
- b "Nothing: drop the call and start a fresh conversation with the visitor's question and only search_records offered." — That is tonight's fix, but restarting now throws away the conversation; the constraint is to recover in place.
- c "A successful `tool_result` saying the draft was created, so the loop continues without an error interrupting the visitor." — A false success misleads Claude and records an action that never happened.
- d ✔ "A `tool_result` for that `tool_use_id` with `is_error: true`, saying the tool writes and lookups use search_records." — Answer every call, with an error result when you won't run it; an instructive note lets Claude switch tools.
Explanation: "If the desk won't run a call, it still answers it: a tool_result with is_error true and a note on what to do instead. Longer term, don't offer a tool to sessions that may not use it."

Map `concept` so that `proofFor` (missed concepts first) can pick them. Coverage: 1.1 ×4, 2.1 ×3, 5.6 ×3.

---

## 8. Implementation notes

### Files to touch

1. **`components/evidence-wall-desk.tsx`**: layout-A branch (`talkLayout()`, `data-dock="talk"`) with `libraryStory`, `TalkLoopCard` and `TalkOpening`, following `night-watch-desk.tsx:80–91, 244–419`. Use `useMissionData`, `useStage`, `usePlayback`, `useBigDayRecord` and `workDay` from `missions/mission-frame.tsx`, not the desk's own copies (`useWallState`, local `usePlayback`). Keep the old panel under `?work=panel`. Move `Caption` (the thread board) so it renders as the box body (thread state keyed by `turn.id`, record cards short until tied, a dotted style for "counts something else"). Fold the scene from `done` (`tiles` via `tileOf`, now with `hidden`; `token` from the last move's `pathFor`). Add `skillCopy` (`practise`, `rule`), no `december`.
2. **`lib/missions/packs/central-library.ts`**: V1 (`counterPaper`; conflict uses tally + counter; day values 95/108, 126/141, 71/79); blended uses Saturday scans + a Sunday door tally (77, 104, 60, measured) instead of the planning note, and `sourcedFigures` shows those two; V2 (Tess for every `create`, a staff `wrong-tool`, `residual` flag); V3 vague description in `context()`; V6 `rounds` argument on `turnFor("pending", pick, { rounds })`; V10 answer-like `guess` text per photo (IMG-402's guess wrong); V11 `misstated(p)` with a `misstated` donor/year per photo; `ask` per people line; consequence texts (§4); concept notes (§2); `copy`/`guide` rewrites; `stakeLabel`/`stakeGoal` (§6); `proofQuestions` (§7), `proofPerDay: 3`; "Gallery door tally"; `normal()` (§5) and `big()` (§6). `rules.kinds` stays (samples for stage 2); its labels drop raw field names.
3. **`lib/missions/evidence-wall.ts`**: `measures` on figures and records, `threadOf` fourth state `other` and `threadNote` for it, `wallReading` as in §3; map the counter (`id: "counter"`) and Sunday tally in `evidenceOf`; a photo figure (donor/year) tied to the exhibit file for `answered` and the photo `unsourced`; `Tile` gains `hidden`. Add `DeskCard`, `cardSettings`, `oldCard`, `soundCard`, `cardToRules`, `rulesToCard`, `playDesk` (§5 table) and `blameOf(step)`. **`scripts/check-wall.cjs`**: the sound card passes normal and opening; the §5 truth table (vague+staff-only fails on `tools`; good+run-all fails on `writes`); the old card's opening counts (noRecord 6, hidden 3, unchecked 8, stray 4) recomputed from code.
4. **`lib/scene/wall-room.ts`**: export `wallPoint(spot, height)`; `focus()` and `zoom` (~1.6); drive Nolan, Tess and Iris (§3), `drivesResidents: true`; the HIDDEN DISAGREEMENT frame. Reframe for the bottom-left box (the comment at `:13` no longer holds). Check at 1440×900 that the five labels and the flag don't overlap or sit under the box (`markerAt` offsets as night-watch did).
5. **`lib/scene/mission-rooms.ts`**: register `wall: buildWallRoom`. **`lib/scene/mission-interior.ts`**: remove the direct wiring (`:20`, `:395`, `!wall` in `:405`, the `wall ?` branch in `:481`, `wall?.update` `:494`). `case "wall"` in `components/certcity.tsx:1112` stays.
6. **`lib/claude/orientations/batch-a.ts:23–24`**: "connector" wording; drop "docent", "connector", "accession" from terms; gloss "exhibit drafts".
7. **`lib/labs/claude/library-search.ts`** (shares this mission's id and data; keep it consistent):
   - `:42, :357, :375`: "Docent door tally" → "Gallery door tally".
   - `:108, :157, :214–222, :305, :378`: "a curator asks to add" → "a staff member asks to add" (Tess keeps the drafts; the curator owns labels).
   - `:249` `figures-kept` diagnosis: "two counts by different methods" is the V1 conflation. → "Keep every record's figure with its method. Two counts of different things (ticket scans and a door tally) aren't a disagreement; two counts of the same thing that differ are, and the disagreement is information. Dropping either silently tells visitors the other is the only measure."
   - `:2, :171, :378`: text after tool results is allowed but discouraged (§2 row).
   - `:155`: "the connector also serves this tool" → "the desk's tool list also offers…" (client tools, not a connector).
   - `search_exhibit` (`:20, :105, :350–354`) stays: in the lab it is the deliberate overlapping tool the learner fixes.
8. **`lib/glossary/claude.ts:26`** (`refusal`): §2 wording, flagged to the glossary owner (shared).

### Shared kit: one addition

- **`WorkModel.item.body?: ReactNode`** (`components/missions/work-layouts.tsx:22`), rendered by `Slip` (`:146`) directly after `headline` (or in its place). **Why:** the way of answering is "work the thing first, then decide", so the thread board must sit above the question. `HandStory.custom` renders after the question, and `box` returns only text fields. `HandStory.box` already returns `WorkModel["item"]`, so `talk-hand.tsx` needs no change. Hide `body` in `[data-review]` like `.slip` (`work-layouts.module.css:485`).
- Everything else is desk-local.

### Risks

- **In-room box width with the thread board.** The SVG threads measure chip and card rects (`Caption.measure`) and need a `ResizeObserver` in the narrower box.
- **Day sizes change** (photo variant, staff lookup, two rounds). Recompute every headline number from `old`.
- **Saved progress.** Existing `MissionRulesState.rules` are keyed by kind with five-route values. `rulesToCard` must read them or treat them as unset and open stage 2 on page 1, so the opening tab doesn't unlock on a card that no longer exists.
- **Stage 2 page 3 is 2.3 territory.** It's framed as a backstop, and the skill tag names it plainly ("scoped tool access"), without adding 2.3 to `objectives`. If the skill system requires every setting to map to a pack objective, fold it into the 2.1 tag as "tools offered per session".
- **The `residual` visitor call** is a modelling choice ("descriptions improve choice without guaranteeing it"). Say it in the run result so it doesn't read as arbitrary: "Even with clear descriptions, one visitor's question reached the write tool."
- **Touch.** Check at 375 px that record cards stack and threads still draw.

### Word-count targets (count before shipping)

| Screen | Target |
|---|---|
| Stage 1 arrival (TalkIntro) | ≤ 90 |
| Stage 1 photo turn / draft call | ≤ 105 |
| Stage 1 caption | ≤ 110 |
| Stage 1 result | ≤ 50 |
| Stage 2 setting page | ≤ 110 |
| Stage 2 run result | ≤ 90 |
| Stage 3 before (goals + plan + guess) | ≤ 120 |
| Stage 3 ending | ≤ 80 |

---

## 9. Response to the critic (revision 2)

**Blocking, all fixed:** `pending` as a real decision (V10, §4); a real "send it back" on photo answers (V11, §4); stage 3 counts no-record and hidden disagreement separately, with a true `stakeLabel` (§6); tools and writes each fail the test on their own, with blame to `tools` first while descriptions are vague (§5 truth table); stage 2 option lengths rebalanced, right never strictly longest (§5); item 3 option c replaced with a rename-only distractor (§7).

**Fact disputes, all adopted after checking the docs:** action-parameter consolidation is documented advice (§2); `is_error` for a declined call cited to both pages and phrased as "answer every call" (§2, item 10); refusal wording with the `reasoning_extraction` exception and the same-model claim marked unverified (§2); text after tool results allowed but discouraged, for the lab (§2, §8 item 7); "1.1 most heavily tested" removed as unverified (§1).

**Improvements adopted:** same-population conflict records (V1); fourth thread state (§3); staff lookup and session scoping (V2, §5 page 3); item 10 stem a check code can do; blended uses a measured Sunday count, not an estimate (item 6, panel); item 4 option b keyword gating; roles fixed (Tess drafts, Iris labels); jargon glossed (V9); Yes/No openings dropped, lengths tied; lab added to Files to touch; page 1 rule covers other stops; full-length descriptions under page 2 More details; caption screen trimmed by design (§4).

**Rejected critique:**
- *"Only `stop_reason` should tell the learner Claude isn't done"*, read strictly as hiding the waiting call. Partly rejected: the speaker line and Claude's words are now neutral, but the box still shows the waiting `search_records` call as a second fact. In a real response the `tool_use` block is part of what the application receives, and hiding it would teach a false picture of the API. The decision stays real because Claude's words read as a finished answer and "send it" is tempting.
- *"Good descriptions cut stray write calls without ending them (1 of 4 still lands)"*, adopted as one `residual` visitor call per day rather than a fixed ratio, so the truth table stays exact in `check-wall.cjs`.

---

## 10. Revision 3 (2026-12-07, after two critiques)

Supersedes the numbers and forms above where they differ.

**World (one table, every turn draws from it).** Four weekends; the door counter was installed on Sunday 8 June, so 7 June has scans and tally only, later Saturdays carry tally and counter, which disagree, and Sundays agree.

| Weekend | Sat scans | Sat tally | Sat counter | Sun door count |
|---|---|---|---|---|
| 7–8 June | 70 | 96 | none | 74 |
| 14–15 June | 83 | 112 | 127 | 90 |
| 21–22 June | 104 | 138 | 155 | 109 |
| 28–29 June | 61 | 88 | 101 | 64 |

The unsourced guess is the midpoint of scans and tally (98 on 14 June, at least 8 from every record); merged numbers (average, weekend sum) never equal a record. A sourced Saturday caption only names 7 June; disagreements only fall on counter Saturdays. Each record's short line names its counting method.

**Stage 1.**
- Photo turns have four answers: send, run the search for Claude, run it and show the person (Claude never sees it), send back. Pair calls offer "both together" against "each as it finishes". A new reply counter is where answers reach the person; the asker stands there.
- Forms added: pending slip (searched, still misstated), two calls at once; wrong-tool question containing "add"; create without "add"; caption forms with "About", a Sunday counter pair that agrees, and a 7 June tally beside the 8 June counter (different days, so send).
- Speakers stay neutral; any push comes from the asker, and the push is right on 30–60% of turns. Follow-ups are labelled "Claude's next stop". Draft boxes show both tool descriptions; every day with one draft kind has the other.
- The result note names the follow-up minutes owed. Miss notes are written from the item and the route taken.

**Stage 2.** Replay starts blank, with no tags; cost lines are "Iris and Tess's time" and "Claude cost".

**Stage 3.** The opening drops the numbers from the headline and labels the old desk's counts.

**Exam.** 11 items: q-window added (different counting windows); q-create and q-end rewritten; q-cutoff moved to `pending`; keys lengthened so no key is the obvious one.

**Checks.** `check-wall.cjs` adds the world checks and the critics' keyword rules for each family (each must stay at or under 70%), and requires every wrong label to share at most one action word with its exam key.

---

## Shared edits

Made in shared files (this mission's own entries only):
- `lib/labs/claude/library-search.ts` and `lib/claude/cases/architect.ts`: station "Catalog terminal" → "Reference desk · catalog search" (both the same, so check-labs holds). "Catalog" stays in the casework station on purpose: check-claude-content reads the station as context, and without it the `connector` key "Read catalog" shares 50% of its words with the nudge.
- `lib/claude/orientations/batch-a.ts` ("library-search"): "connector" wording replaced ("a tool the desk runs"; decide what happens each time Claude stops, and what goes on the exhibit wall); unused term "exhibit drafts" dropped. "connector", "docent" and "accession" stay listed because the lab still uses them.
- `lib/claude/mission-experiences.ts` ("library-search"): arrival and both interviews rewritten for the reading room (Nolan: unchecked answers and stray draft entries; Tess: 98 on the panel (was 89; updated 2026-12-07 for the new world table), door tally vs door counter). No log dumps or answer keys.

Wanted from kit owners (not made):
- `components/certcity.tsx` names the room's button "Open the exhibit wall"; stage 1 opens with "Open the reference desk". Consider "Open the reference desk" there too.
- `TalkPlan` has no per-page "More details" fold, so page 2 shows each option's description as a code line instead of the full-length descriptions (§9 asked for them under More details). A `details` slot on `PlanSetting` would allow it.
- The room is already registered (`keyed<WallScene>("wall", buildWallRoom)` in `lib/scene/mission-rooms.ts`); no wiring change needed.

Play-through 2026-12-06 (kit issues, worked around locally where possible):
- `ProofChoices` in `components/shift-panel.tsx` renders option rationales as plain text (no `renderCode`), so backticks showed literally. Worked around: the pack's exam rationales carry no backticks.
- The stage-1 day recap column wraps mid-word at 1440 ("Run the agen t loop"). Needs a wider or `min-content` column in the kit's recap grid.
- `TalkHand` and `TalkPlan` stack both hints above the choices, so the box scrolls 15–85px once both are open (0 without hints). A collapsible or replacing second hint would keep it in one screen.
- The stage-2 run had no focus that framed both the wall and the desk above a bottom box; added a local `"day"` focus in `wall-room.ts` and used it from `stepScene`. A kit-level "frame the room above the box" focus would serve other rooms too.

Revision 3 (2026-12-07), kit asks found by the critics and not fixable in this mission's files:
- The skill chip popover (pack skills / `ExamPrimer`) shows the key rule before play; it should wait until the learner has met the kind.
- `TalkHand`'s queue counter doesn't move when a turn returns as a follow-up, so "1 of 3" can sit still for two screens. Worked around with the "Claude's next stop" label and the result note.
- The "Progress 1 of 3" block repeats what the queue counter says; one of the two should go.
- `proofFor` picks bridge questions by the ticket's first concept only; a day that touches two concepts never bridges the second.
- On phones the rule line is open by default and pushes the choices below the fold; it should start folded.
