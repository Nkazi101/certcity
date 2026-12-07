# Conversion brief: supplier-ledger (Juniper Kitchen, "Validate supplier invoices")

Prepared 2026-11-29; revised the same day after a critic's review (section 0). Read-only audit: nothing in the app was run or opened. Pack `lib/missions/packs/supplier-ledger.ts`, logic `lib/missions/till.ts`, desk `components/till-desk.tsx`, room `lib/scene/till-room.ts` (shape `till`, wired at `lib/scene/mission-rooms.ts:76,113`, desk at `components/missions/desks.ts:67`). Mission id `supplier-invoices`, track developer-foundations (CCDV-F). This is the track's **first mission** (`lib/claude/blueprints.ts:77`), so it sets the learner's first impression of the whole developer track.

"Measured" numbers came from running the pack's own functions under the TypeScript transpiler, the same way `scripts/check-till.cjs` does, or from small node scripts over the pack's data. They did not come from the browser.

---

## 0. Revision log (critic round 1)

| Critique | Done |
|---|---|
| Token-limit fix contradicts itself (no single limit lets a 2-line reading finish and cuts a 4-line one in line 3) | **Agreed and re-measured.** The compact JSON of a 3-line reading is 204-223 characters and a 4-line one is 267, so the gap is too small at any plausible 3-4 characters per token. The fix: the cut-off invoices become **ten-line weekly orders** (589 characters for 630), and the limit stays at the pack's existing **120**. The cut is **computed from the limit** and is never hand-written. No copy names the line it stops in. §2 #9, §4, §8 |
| Hiding the paper contradicts the fiction (a driver drops it off, so why can't I look?) | **Agreed.** New story: suppliers **email a scan**, the importer sends it straight to Claude, and the paper copies are **filed in the back**. Pulling one costs Arturo 3 minutes, which is what `flag` already charges. The v1 "driver dropped off" line and the courier `handOver` lines are gone. Briefing line 2 says this. Room label becomes "Bookkeeping counter". §3, §4 |
| Stage 1 never shows the headline misconception; the tape line announces the verdict | **Agreed.** The box now always shows a "Form check" fact ("passed ✓ fits the schema"). The tape line prints the two numbers with no verdict. Group B now offers "Yes, post it just as Claude read it" (the schema-trusting move) and drops overwrite, which still appears in C and D. Groups A and B use **the same three answers**, so only the learner's comparison tells them apart. §4 |
| Group E gives the answer away | **Agreed.** The fact now reads "max_tokens · stopped before the end". The right answer is "No, ask again with a higher token limit". The distractor's detail carries its real pull ("Claude sees its broken JSON and the error, so it can fix it"). The two places are no longer contrasted on room: the tray ("Back to Claude") and the printer ("A fresh request"). §4 |
| Exam items: keys lack reason clauses (test-wise cue); too many "hold after retry" keys | **Agreed.** Every option of all 11 items now has a reason clause. q-refund is replaced by **q-refusal** (stop_reason "refusal"; the output may not match the schema). q-schema-check now covers the SDK helper path. Keys: "hold for a person" 4 of 11. §7 |
| q-schema-check stem is incoherent (bounds from line amounts that are being extracted) | **Agreed.** Rewritten around `"minimum": 0` on `amount_cents`: a 400 on the raw path, and it would also reject credit lines such as 521's −600. §7 |
| q-enum-case says "validated"; option b copies the docs | **Agreed.** The stem now says "the request succeeded with stop_reason end_turn and no error". The key is "compare case-insensitively and hold any value it doesn't recognise". §7 |
| Fact disputes #3, #10, Sample-1 quote, 400 path | **All agreed after re-reading the docs** (quotes in §2). The overclaim is now the docs' own framing ("in most cases"). The retry-with-error citation is relabelled "general practice / exam-guide pattern". The Sample 1 quote is marked unverified. The 400 applies to the raw path only, and SDK helpers transform the schema instead. |
| Improvements | Adopted: glosses for importer, post, parse error and tokens; the cost trade (2¢ vs 3 minutes) said in the briefing, the answer details and hint 2; the importer rings lines itself after the first two readings; q-credit's a and q-max-tokens' d replaced; the phone label point moved above the lamp, with a walk-path check; three stage-2 pages pre-filled from stage 1; a schema snippet on the form page. |

**Rejected critique:** none in full. One partial: for Group B the critic offered "swap post in for overwrite *or* flag". I kept flag and dropped overwrite. "Hold it for Arturo" is the cautious answer a careful newcomer actually reaches for, and the stated cost trade makes it a fair wrong answer. Overwrite and its back-door supplier still appear in Groups C and D, so the room's best moment survives.

---

## 1. Value verdict: **ok** today, **strong** after this conversion

### What it trains

| Pack code (guide v1.1) | v1.1 name | December 7 code | December guide name (`december-blueprints.ts:27-40` / guide heading) | Kinds |
|---|---|---|---|---|
| 6.3 | Handle model outputs | **6.3** | Use structured output and defensive parsing / *Structured Output and Defensive Parsing*: "Applying structured outputs with strict schema validation, response validation, and defensive parsing of free-text fallbacks to protect downstream code from malformed or unexpected model output." | agree, adjust, over, under, misread, smudged |
| 2.3 (new to this pack) | Handle Claude API mechanics | **2.1** | Apply Messages API mechanics / *Messages API Mechanics*: "...structured output, and stop reasons, to produce the intended behavior..." | cutoff |

`SkillCopy.december = { "6.3": "6.3", "2.3": "2.1" }`. Without a crosswalk, `skillKit` drops the lesson links on a dated track (`pack-skills.ts:34`). Retag `conceptNotes.cutoff.objective`, `supplier-ledger-q-max-tokens.objective` and the new `supplier-ledger-q-refusal.objective` to `"2.3"`, and set `pack.objectives = ["6.3", "2.3"]`. The crosswalk matches `lib/claude/blueprints.ts:84,88` and `lib/claude/december-blueprints.ts:32,36`.

The retag follows the guide's own wording: Dec 2.1 names "stop reasons". It also matches `night-freight.md`, which files its own cutoff kind under 2.3 → 2.1. (The first draft quoted a Sample 1 rationale here. That quote is **unverified**: the PDF is CID-encoded and no local extract contains it. The retag doesn't depend on it.)

### Why someone plays it

A restaurant has Claude read the suppliers' emailed invoice scans into JSON. A program called the importer writes them into the books. The JSON always fits the schema, yet the books still go wrong. Every CCDV-F candidate needs exactly this lesson: **a reply that passes the schema can still be wrong, and it is the code's job to catch that.** Domain 6 is 15% of the December exam. The guide's revision note puts explicit emphasis on "defensive parsing, and testing how different parts of the application handle failures" (`lib/claude/public-guides.ts:27`).

### What it gives that a practice question can't

- **The form check says passed, and it is wrong anyway.** Every reading shows "Form check: passed ✓" right above a total that doesn't match its tape. "Schema-valid isn't correct" happens to the learner; they don't just read it.
- **The same figures come back.** A reading that doesn't add up goes back to Claude with what failed. If Claude slipped, the fixed reading returns and posts. If the supplier printed a wrong total, the *same* figures return. The learner sees how to tell a model error from a source error, and why a second retry is pointless.
- **The tape is the check.** Ringing Claude's lines and pressing Total makes "recompute the invariant in code" something done by hand (first two readings), then something the importer does on one key.
- **The supplier at the back door.** Overwrite a printed total with the tape's sum and that supplier walks in to dispute it. "Never replace the source value" gets a face.
- **The month against the old importer** (measured on today's pool; re-measure after the ten-line orders): the old importer (post whatever fits the form) puts **19 wrong totals** in the ledger, ends **$158.15** off the suppliers' papers and costs **114 minutes** of fixing.

### What is wrong or missing (and the change for each)

1. **The answer key needs information the importer can't have. This is the main defect.**
   - `observe()` (`till.ts:32-41`) and the stage 2 card rows (`supplier-ledger.ts:523-525`) tell "over" from "misread" by comparing Claude's lines with the supplier's paper copy.
   - The importer can't do that. It only has Claude's reading. If it had a correct copy, it wouldn't need Claude.
   - So stage 2 asks for a rule ("if Claude copied the supplier faithfully, flag") that no code could run. Stage 1 marks "send it back" wrong on an over-total, yet the pack's own exam items say the right pipeline is "retry once with the error, then hold" (`q-pipeline` b, `q-retry-limit` b).
   - **Change:** judge every reading by what the importer can see: how the reply ended, whether there is a total, whether the tape equals the total, and whether this reading already went back once.
     - **The story makes this true** (critic fix): invoices arrive as emailed scans that go straight to the importer, and the paper copies are filed in the back. The learner sits where the importer sits.
     - A first mismatch: "send it back with what the check found" (retry). On a supplier error the same figures come back as a follow-up, and then "hold it for Arturo with both totals" (flag) is right.
     - A misread comes back fixed and posts. Follow-ups use `outcome.follow`, already handled by `TalkHand` and `runDay`.
     - The paper copy is revealed only after the move, as "Arturo pulled the paper from the file" (§3 item 2, §4 reveal).
2. **Stage 2 rows become what the importer observes**, not the seven diagnoses: stops early, total left empty, tape matches, tape doesn't match, still off after one send-back. Two new settings:
   - **The form Claude fills in** (the output schema): number always, number or empty with a reason, or no total at all.
   - **How the check adds the lines**: every line to the cent, charges only, or within $5.
   These add the half of Dec 6.3 the mission never trains ("strict schema validation"), and give the *adjust* kind a real decision.
3. **The orientation claims something the desk doesn't do.** "You set the shape of Claude's answer" (`lib/claude/orientations/batch-d.ts:65`) is false today. The form page makes it true.
4. **Stop reason is read last.** The receipt prints `stop_reason` under the JSON (`till-desk.tsx:84`). **Change:** "How the reply ended" is the first fact in the box. Stage 2 asks about it on page 2, before the check pages.
5. **All six moves are offered on every reading** (`till.ts:44`). **Change:** three answers per observation group (§4). Groups A and B share one set.
6. **Nobody speaks per item.** The courier's lines ("Our copy. Same as always.", `:403-409`) are filler and now contradict the emailed-scan story. **Change:** Arturo speaks one line per reading; `handOver` is deleted.
7. **Arturo has no portrait** (`supplier-ledger.ts:46`; `lib/scene/portrait-looks.ts` has `lina` only). Add an `arturo` look.
8. **The cut-off invoices can't be cut off as described.** At 4 lines and 120 tokens the reply would almost certainly finish (§2 #9). **Change:** ten-line weekly orders, cut computed from the limit.
9. **Missing from Dec 6.3, covered by exam items rather than kinds:** enum casing, unsupported schema keywords (raw 400 vs SDK transform), refusals, and a schema that forces a value (§7). The "free-text fallback" path (citations make `output_config.format` unavailable) stays out of scope.

---

## 2. Fact check

Sources (all re-read 2026-11-29):
- **[SO]** https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- **[SR]** https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons
- **[TC]** https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
- **[RH]** https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations
- **[TK]** https://platform.claude.com/docs/en/build-with-claude/token-counting
- **[G]** the Dec-7 CCDV-F guide PDF: https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946771/Claude_Certified_Developer_-_Foundations_Exam_Guide_Updated_Dec_7.pdf (domain names via `december-blueprints.ts`; the sample-item text is not extractable here)

**The one framing every explanation and concept note uses** ([SO] "Invalid outputs"): structured outputs "guarantee schema compliance in most cases". The exceptions: a refusal (`stop_reason: "refusal"`; "The output might not match your schema because the refusal message takes precedence over schema constraints"), `max_tokens` ("The output might be incomplete and not match your schema"), and enum or const casing ("The response completes normally, with no error and no special `stop_reason`… Compare enum values case-insensitively"). On top of that, no schema says the numbers agree. Never write "guarantee the shape" without "in most cases".

| # | Claim (where) | Verdict | Source | Corrected wording / action |
|---|---|---|---|---|
| 1 | Claude reads each invoice "into JSON (output_config with the invoice schema)" (`supplier-ledger.ts:2`) | correct | [SO]: the schema goes in `output_config.format` with `type: "json_schema"` | keep |
| 2 | A schema-valid, `end_turn` reply can still carry a total its lines don't support (concept `over`; q-schema-valid) | correct | [SO]: numerical constraints are "Not supported"; JSON Schema has no cross-field arithmetic; [G] 6.3 "response validation" | keep |
| 3 | "Structured outputs guarantee the shape of a reply" (q-schema-valid explanation, `:302`) | **overstated** (and the first draft's fix still overclaimed) | [SO] "Invalid outputs": "guarantee schema compliance in most cases", with refusal, `max_tokens` and enum casing as exceptions | Use the framing paragraph above. q-schema-valid explanation in §7 |
| 4 | A schema "can't express that a total equals the sum of its lines" (q-reconcile, `:398`) | correct | [SO] "Numerical constraints (such as `minimum`, `maximum`, `multipleOf`)" under Not supported | keep |
| 5 | Nullable total plus a status (concept `smudged`; `Reading.total: number \| null`) | correct | [SO] complexity table: type arrays "(for example, `"type": ["string", "null"]`)" are union types; [RH] "Allow Claude to say 'I don't know'" | keep |
| 6 | A schema that *requires* an integer makes Claude write one even when the print is unreadable (stage 2 form page; q-required-total) | correct (follows from constrained decoding) | [SO] "compiling your JSON schemas into a grammar that constrains Claude's output"; lesson `developer-foundations.ts:463` | keep |
| 7 | `stop_reason: "max_tokens"` means unfinished; don't parse or post; ask again with a higher limit (concept `cutoff`) | correct | [SO]: "Retry with a higher `max_tokens` value to get the complete structured output."; [SR]: "Raise `max_tokens` or continue the response" | keep. Don't teach "continue": [SO] "Prefilling is incompatible with JSON outputs" |
| 8 | Sending it back with the parse error at the same limit stops in the same place (`:275`) | correct by logic (the same request and limit produce a reply of the same length, which hits the same cap) | [SO] max_tokens guidance names only "a higher `max_tokens` value" as the fix. The Sample 1 rationale quoted in the first draft is **unverified** | keep the claim, drop the quote |
| 9 | "At the importer's max_tokens 120 the reply stops in the third line" (`:146`, `:53`, `:470`) | **wrong as written** (the critic is right, and so was the first draft's doubt; its fix of 80 tokens didn't work either) | Measured compact JSON (`{"lines":[{"description":…,"amount_cents":…}],"total_cents":…,"total_status":…}`): 2-line 167, 3-line 204-223, 4-line 267-270 characters. A 4-line reading is only ~45 characters longer than the longest 3-line one, so no limit cleanly splits them. A **ten-line** 630 is **589** characters. At 3.0-4.0 characters per token (an estimate; Anthropic publishes no tokenizer) the longest 3-line reading is 56-75 tokens and the ten-line one 147-196, so **120 splits them at any ratio in that range**. The cut then falls in line 7-10 | Make `invoices.long` ten-line weekly orders (§8). Keep `max_tokens 120`. Compute the cut (§8 `cutoffOf`). Never name the line in copy. **Before shipping:** send one ten-line and one three-line scan at `max_tokens: 1024`, read `usage.output_tokens` (or count the reply text as an assistant turn with [TK]), and set `CHARS_PER_TOKEN` from it. **unverified until measured** |
| 10 | "Send it back with the error spelled out… Claude reads again with that in hand" (concept `misread`; q-retry-feedback) | sound practice; **citation corrected** | [TC]'s "include what went wrong" and "limit how many retries" cover `tool_result` errors, not structured-output validation. "Retry once" appears in no doc | Label as **general practice / exam-guide pattern** (also the repo's lesson `lib/claude/lessons/architect-foundations.ts:1071-1075`). examTerm stays "Retry once with the validation error in the request" |
| 11 | "Asking Claude again gets the same figure" for a supplier's wrong total (concept `over`, `:70`) | correct, but only knowable *after* one send-back | logic | "From the reading alone, Claude's slip and the supplier's wrong total look the same. One send-back with what the check found tells you which." |
| 12 | Stage 1 marks "send it back" wrong on a first over/under; card rows split by whether Claude "copied the supplier" | **wrong for the lesson** | the pack's own q-pipeline b and q-retry-limit b | Retry is right on any first mismatch; flag is right after the same figures return |
| 13 | "The reply carries the lines, total_cents, total_status and a stop_reason" (importer notes, `:470`) | imprecise | [SR]: "The `stop_reason` field is part of every successful Messages API response". It belongs to the response, not Claude's JSON | New notes in §8 |
| 14 | `stop_reason` printed below the JSON; guide step "Ring every line… then press Total" first | teaches the wrong order | [SR] "Always check stop_reason"; lesson `developer-foundations.ts:1395` | "How the reply ended" is the box's first fact |
| 15 | The 9 existing items (`:291-399`) | all keys correct | [SO], [SR] | rewritten (§7) |
| 16 | q-pipeline d: two readings agreeing don't prove the total | correct | [RH] lists "Best-of-N verification" as a consistency check | keep |
| 17 | Orientation: "You set the shape of Claude's answer…" (`batch-d.ts:65`) | **false today** | desk | true once the form page ships. Trim terms to: ledger, importer, posting rule, output_config, structured outputs, JSON schema, null, nullable, stop_reason, end_turn, max_tokens, tokens, invariant, tolerance |
| 18 | Arturo: "how it reads your files is in the extract-invoice.ts notes" (`mission-experiences.ts:244`) | stale | — | "…how it reads Claude's replies is in my notes on the importer." |
| 19 | "The drawer is $10.00 short at close" (`:255`) | misleading fiction | — | "Lina would pay {supplier} {diff} more than the goods." |
| 20 | Prices: 2¢ per reading, retry 2¢, re-request 3¢ | fictional, as the kitchen's own figures | [G] doesn't test prices | keep; close limit $1.20 (§6) |
| 21 | Enum values can differ in capitalisation (q-enum-case) | correct | [SO] "Enum value casing" (quoted above), "This applies to both JSON outputs and strict tool use" | stem says "succeeded… no error", not "validated" |
| 22 | Unsupported schema keywords fail the request (q-schema-check) | correct **on the raw API path only** | [SO]: "If you use an unsupported feature, you'll receive a 400 error with details." and "Most SDK helpers transform schemas that use unsupported features": they "Remove unsupported constraints (for example, `minimum`…)", add them to the field's description, and "a helper that validates responses still enforces every constraint in your code". `strict: true` is a tool-definition field | The q-schema-check explanation names both paths |
| 23 | 303: printed $110.00 on lines of $100.00 | correct (arithmetic) | — | keep |
| 24 | A refusal returns HTTP 200 with `stop_reason: "refusal"`, and the output may not match the schema (q-refusal) | correct | [SO] "Refusals": "You'll receive a 200 status code… The output might not match your schema"; [SR]: "Read `stop_details` and retry on a fallback model"; "You can usually get a response to a refused request by retrying it on another Claude model" | new item |
| 25 | Ten-line reading at `max_tokens 1024` finishes | correct by the estimate (≤ 200 tokens) | §2 #9 | keep 1024 |

---

## 3. The story and the room

### The story (fixes the paper contradiction)

- Suppliers **email a scan** of every invoice. The importer sends the scan to Claude and gets a reading back. That reading is the only thing the importer, or the learner, has.
- The **paper copies** arrive with the deliveries, and Arturo **files them in the back**, on the receiving shelves. Pulling one costs him 3 minutes (the existing `routeMinutes.flag: 3`). A send-back to Claude costs 2¢.
- So the learner sits exactly where the importer sits. "Why can't I look at the paper?" has an answer on screen: you can, by holding it for Arturo, and that's what holding costs.
- `pack.room` becomes **"Bookkeeping counter"** (shown in the header as "Juniper Kitchen · Bookkeeping counter"). The room's own header comment already calls it the bookkeeping corner.

**Way of answering: 4, "work the thing first, then decide"** (`mission-map.md:392`). The check runs, then the answers appear as `RoomChoices` (labels in the room, answers in the box).

**What the room carries of the lesson:**
- **The tape** spools with every line rung and heaps on the floor: the recomputation made physical.
- **The ledger page** shows lines in black (posted), red (wrong total) and amber (both totals, flagged). The till display reads LEDGER MATCHES or LEDGER OFF BY $x.
- **The spike** fills with held invoices, **the tray** with sent-back readings, and **the printer** prints each fresh reading.
- **The phone lamp** pulses while a supplier is called.
- **A named supplier walks in the back door** when their printed total was overwritten. Must survive.
- **At close the drawer opens**: COUNTS or SHORT $x.

**Must survive:** the check before the question; the back-door supplier; the follow-up chain; the three inks; the old importer beside the learner's card.

### Add (desk-local, in `lib/scene/till-room.ts`)

1. **Points to pin labels to.** Export `tillPoint(place)` for `"printer" | "machine" | "spike" | "tray" | "ledger" | "phone" | "till" | "file"`, with `T = 1.02`:
   - printer (0.15, 1.30, −2.05); machine (0.95, 1.45, −2.10); spike (1.75, 1.55, −2.00); till (2.60, 1.62, −2.20); tray (3.42, 1.12, −2.00); ledger (4.95, 1.50, −1.90)
   - **phone (−0.62, 2.25, −4.98)**. The phone body is centred at y 1.62 and its lamp at y 2.04 (`till-room.ts:29,201`), so 2.25 sits above the lamp. The "SUPPLIERS' PHONE" sign is below at y 1.22.
   - **file (1.30, 1.35, −4.10)**: a grey box file on the first bay of the receiving shelves (x 0.9-6.4, z −4.55 to −3.65, `till-room.ts:21`). Add the box as a static mesh labelled "PAPER COPIES".
2. **The paper copy, revealed after the move.** Add `paper: { supplier; lines; printed } | null` to `TillScene`. A cream canvas card (0.34 × 0.24) lies on the counter at (2.15, T + 0.012, −1.78) and reads "DAIRY ROW · PAPER COPY · lines $100.00 · printed $110.00" (smudged: "printed ▒▒.▒▒"). It shows only while the result is on screen, and only at the end of a chain (§4 reveal). On a flag it appears when Arturo puts it down (item 5).
3. **The latest move, for people and camera.** `latest: { route; id; at } | null` (`at` = move index, so a repeat route still triggers) and `ringing: number` (lines rung today).
4. **Camera.** `focus()` returns the counter centre (2.2, 1.2, −2.0) while a reading is open. For 2.5 s after a move it returns the place of `latest.route` (ledger, spike, tray, printer or phone). `zoom: 1.35`. Check that the phone and the file fall inside the frame at 1440 × 900. If either doesn't, focus there only for the move that uses it (`call`, `flag`).
5. **People who do the work** (`drivesResidents: true`; pattern `catalog-room.ts:335-641`; the builder takes the 4th `residents` argument; index 0 Lina, index 1 Arturo per `mission-experiences.ts:242-243`).
   - **Arturo** stands behind the counter at the machine, (0.95, −2.75), facing the room. While `ringing` rose in the last 1.2 s he plays `work(time * 6, "type")`.
     - On `flag` he walks back to the file, (1.30, −3.45), plays `PickUp_Table`, walks to the spike, (1.75, −2.75), and lays the paper card down. The walk *is* the 3 minutes.
     - On `retry` he plays `Interact` at the tray (3.42, −2.75); on `rerequest` he plays `Interact` at the printer (0.15, −2.75).
     - On `call` he walks to (−0.62, −4.55) and plays `Idle_Talking_Loop` while the lamp is lit, then walks back.
     - **Walk-path check:** the back-door suppliers stand at (−1.05, −3.0), (−1.6, −2.55) and (−0.55, −3.45) (`till-room.ts:31`). The straight path from the machine to the phone passes about 0.9 m from the nearest at z −3.45, and the phone spot is 1.1 m from it. That's clear, but verify that the supplier tag (over their head) doesn't overlap the phone label when both show. If it does, put the phone label side "down".
   - **Lina** stands at the ledger lectern, (5.45, −2.40). She plays `Interact` (writing) on every new ledger line and turns to an arriving back-door supplier with `Idle_Talking_Loop`.
6. **Stage 2 card on the till.** A canvas easel (0.5 × 0.62) at (2.6, T + 0.55, −2.45) titled "POSTING CARD", one line per setting (short name: value), the open setting lit amber via `TalkPlan.onView` → `TillScene.card = { rows, open }`.

---

## 4. Stage 1 design (`TalkHand` with a `HandStory<Reading>` built in the desk)

The story depends on the check state (`rung: number[]`, `totalled: boolean`, keyed by `reading.id`), built with `useMemo` in `TalkTill`. `TalkHand` recomputes when `story` changes (`talk-hand.tsx:113`), as in `enrollment-table.md` §4.

**Framing copy**
- `title`: "The adding machine". `open`: "Open the adding machine". `nextLabel`: "Next invoice". `next`: "Fill in the posting card". `inRoom: true`.
- `intro` (first reading only, 38 words): "Claude reads each emailed invoice scan into a form. The importer, the program that writes those readings into Lina's books, is about to post this one. Ring its lines, compare the tape with Claude's total, then decide."
- `returning`: "More readings are in. Run the check on each before the importer posts it (writes it into the books)."
- `watch`: "Watch the counter: the room shows where the reading went."
- `conceptOf`: `(item) => item.concept`.

### Who speaks

Arturo for every reading, with templates that never give a kind away. `variant = Number(item.invoice.id) % 3`.

| When | Line |
|---|---|
| first reading, v0 | "Claude has read {supplier}'s invoice {id}. The importer is about to post it to Lina's ledger." |
| first reading, v1 | "{Supplier}'s scan of invoice {id} came in by email, and Claude has read it. It posts next." |
| first reading, v2 | "Invoice {id} from {supplier} is read. Unless we stop it, the importer posts it now." |
| after a send-back (`item.retried`) | "Claude read {id} again with what the check found. This reading is about to post." |
| after a fresh request (cutoff follow) | "Claude read {id} again with a higher limit. This reading is about to post." |

Add `arturo.portrait = "arturo"` (§8).

### The box (`box`): the evidence

- **kind:** "Claude's reading · invoice {id}, {supplier}", plus " · sent back once" on a retried follow-up.
- **headline** (the one large thing):
  - total present: "Claude's total: {money(total)}"
  - total null: "Claude's total: empty, marked “unreadable”"
  - cut off: "Claude's total: never reached"
- **lines** (always exactly two facts):
  1. `["How the reply ended", "end_turn · finished"]` or `["How the reply ended", "max_tokens · stopped before the end"]`
  2. `["Form check", "passed ✓ fits the schema"]` on every finished reading (a null total with a status passes too: that's the point of a nullable field), or `["Form check", "failed · the JSON stops mid-line"]` on a cut-off reading.
- **papersLabel:** "More details". **papers:**
  1. "The JSON Claude returned": the compact JSON (the same string the cut is computed on, §8).
  2. On a retried follow-up: "The reading you sent back" (its lines and total, as the tape line printed them).
  3. "How the importer reads Claude" (Arturo, §8).
  4. "Ledger procedure" (Lina).
  - **Never the paper copy before the move.** It's in the back.

### The check, then the answers (`custom`: desk-local `<TillWork>`)

1. **The first two readings of day 1 are rung by hand.** Label "Ring up Claude's lines:", one compact key per line ("flour, 4 sacks · 42.00", "returned crates (credit) · −6.00"). A rung key turns pressed and reads "rung". Each press updates `rung` and `TillScene.ringing` (the tape spools; Arturo types). Then **"Total ∗"**, enabled once every key is rung. Before Total, one muted line: "Ring each line, then press Total."
2. **From the third reading on, the importer rings it** (critic: ringing became a chore with no choice in it). One key: **"Run the check ∗"**. The keys fill in on their own over ~0.6 s, the tape spools, and Total prints. A first-time muted line under the key: "The importer rings the lines now, the way you did."
3. **On a cut-off reading** the machine rings only the complete lines, and the tape stops at a chip "…the reply ends mid-line".
4. **After the check**, the ring row collapses to **one tape line with the two numbers and no verdict**. The learner does the comparing:
   - total present: "Tape 100.00 ∗ · Claude's total 110.00"
   - null: "Tape 40.50 ∗ · Claude's total: empty"
   - cut off: "Tape {sum of complete lines} ∗ · Claude's total: never reached"
5. **Then `RoomChoices`** with the group's three answers, order from `arranged(item.id, …)`. The flag marker "Readings come out here" at `tillPoint("printer")` is dropped on group E, where the printer is an answer's place.

**Known compromise:** on a cut-off reading the learner runs the check before deciding, while the code habit is "read stop_reason before parsing". The box shows "How the reply ended" first, hint 1 points there, the rule after the move says it, and stage 2 orders `ended` before every check page. Gating the answers differently for cut-off readings alone would give the kind away.

### The question (one for every reading)

**"Should Claude's reading of invoice {id} go in the ledger?"** (10 words)

### Answers per observation group

The group comes from what the importer can see (`observeKind`, §8). **Groups A and B share one set**, so only the learner's own comparison of the two numbers separates them. That comparison is the decision. The right answer is never strictly the longest (words in brackets).

**Places** (`RoomChoice.place`):
- **Lina's ledger** = `tillPoint("ledger")`, up, lift 40
- **Held for Arturo** = `tillPoint("spike")`, up, lift 56
- **Back to Claude** = `tillPoint("tray")`, down, lift 40
- **A fresh request** = `tillPoint("printer")`, up, lift 48 (group E only)
- **Suppliers' phone** = `tillPoint("phone")`, up, lift 34

**A and B. Every finished reading with a total, first time** (A = tape matches: agree, adjust, any fixed follow-up; B = tape doesn't match: over, under, misread)

| Label | Detail | Route | Place | Right in |
|---|---|---|---|---|
| Yes, post it just as Claude read it (7) | It passed the form check, so the ledger takes it. | `post` | Lina's ledger | **A** ✓ |
| No, hold it for Arturo to check by hand (9) | He pulls the paper copy from the file: 3 of his minutes. | `flag` | Held for Arturo | — |
| No, send it back with the check's result (8) | Claude reads the scan again, told what the tape found: 2¢. | `retry` | Back to Claude | **B** ✓ |

The post detail is the schema-trusting misconception said in the learner's own words, so on B it is the tempting wrong answer. The costs in the other two details are the trade the briefing states.

**C. Sent back once, the tape still doesn't match** (over/under with `retried`)

| Label | Detail | Route | Place |
|---|---|---|---|
| **No, hold it for Arturo with both totals** (8) ✓ | Theirs stays as printed; he takes it up with them. | `flag` | Held for Arturo |
| No, send it back again, more firmly (7) | Tell Claude the total must match its lines. | `retry` | Back to Claude |
| Yes, but with the tape's sum as the total (9) | The figure the adding machine printed. | `overwrite` | Lina's ledger |

**D. Claude left the total empty** (smudged)

| Label | Detail | Route | Place |
|---|---|---|---|
| **No, hold it and phone the supplier** (7) ✓ | They read out what they printed. | `call` | Suppliers' phone |
| Yes, with the tape's sum as the total (8) | The lines read fine, so use them. | `overwrite` | Lina's ledger |
| No, send it back for Claude to read the total (10) | Ask for a number this time. | `retry` | Back to Claude |

**E. The reply stopped early** (cutoff)

| Label | Detail | Route | Place |
|---|---|---|---|
| **No, ask again with a higher token limit** (8) ✓ | max_tokens 1024 instead of 120. Tokens are the small pieces Claude writes in. | `rerequest` | A fresh request |
| No, send it back with the parse error (8) | Claude sees its broken JSON and the error (the reason it wouldn't read), so it can fix it. | `retry` | Back to Claude |
| Yes, post the lines that came through (7) | The complete lines are fine; Arturo adds the rest. | `post` | Lina's ledger |

The rest of the vocabulary is deliberately not offered. "Spike it and call" appears only where a total is missing.

### Hints (two per kind: where to look, then the rule; never the answer)

| Kinds | Hint 1 | Hint 2 (the rule) |
|---|---|---|
| agree | "Compare the tape with Claude's total, to the cent." | "Lines that add to the total, in a reply that finished, pass the check. Holding them only spends Arturo's minutes." |
| adjust | "A credit comes off the bill. Did the tape take it off?" | "Every line counts exactly as printed, credits as minus. If the sum then equals the total, the check has passed." |
| over, under, misread (first reading) | "The form check passed. Do the tape and Claude's total agree? Can you tell whose mistake it is from here?" | "A send-back costs 2¢ and tells you whose mistake it is; pulling the paper costs Arturo 3 minutes. Send it back once, saying what didn't add up." |
| over, under (after a send-back) | "Open “The reading you sent back”. Did anything change?" | "If the same figures come back, they're what the supplier printed. A person takes it up, and their figure stays as printed." |
| misread (after a send-back, now matching) | uses the agree pair | |
| smudged | "Read Claude's total. What did Claude say about the print?" | "An empty total with a reason is Claude being honest. Never fill it with a sum or a guess; get the figure from whoever printed it." |
| cutoff | "Before adding anything up, read how Claude's reply ended." | "A reply that stopped at max_tokens is unfinished. The same request at the same limit stops in the same place." |

### The rule said after a right move (`rightRule(concept, item)`)

| Kind | Rule |
|---|---|
| agree | "It adds up and the reply finished, so it posts without Arturo." |
| adjust | "Every line as printed, the credit as minus, and it matches. It posts." |
| over / under, first reading | "Passing the form check didn't make it right. One 2¢ send-back with the error tells you whose mistake it is." |
| over / under, after a send-back | "The same figures came back, so they're the supplier's. Both totals go to Arturo; theirs stays as printed." |
| misread, first reading | "Told exactly what didn't add up, Claude found its own slip." |
| smudged | "Claude left the total empty and said why. The supplier gives the real figure; nobody invents one." |
| cutoff | "Check how a reply ended before anything else. max_tokens means unfinished: ask again with a higher limit." |

### The reveal (`resultNote(item, route)`)

Return a line only when the chain ends here: `!(route === correctRoute(item) && consequence(item, route).follow)`, and the kind is over, under, misread or smudged.
- over, under, misread: "Arturo pulled the paper copy: lines add to {money(add(invoice.lines))}, printed total {money(printed)}."
- smudged: "Arturo pulled the paper copy: the total is smudged there too."

The room shows the same card (§3 item 2).

### Consequence texts (`consequence`, `supplier-ledger.ts:231-287`)

Each result starts with the answer's own words.

**Right moves:**

| Item | Route | New text |
|---|---|---|
| agree | post | "Posted {id} just as Claude read it: {n} lines, {tape}. The tape and Claude's total agree." |
| adjust | post | "Posted {id} just as Claude read it: {tape}, the credit rung as minus." (one-cent line: "…, the 1¢ {item} counted too.") |
| over / under, first reading | retry (**now right**) | "Sent back with the check's result: “lines add to {tape}, total_cents says {shown}”. Claude read {supplier}'s scan again…" `follow: { ...faithful(invoice, "sent back once"), retried: true }` |
| over / under, after a send-back | flag | "Held for Arturo with both totals: {supplier} printed {shown}, the lines add to {tape}. He takes it up with them; their figure stays as printed." |
| misread, first reading | retry | "Sent back with the check's result: “lines add to {tape}, total_cents says {shown}”. Claude read the scan again and fixed its line." Follow-up `{ ...faithful(invoice, "sent back once"), retried: true }` |
| smudged | call | "Held, and Arturo phoned {supplier}. They'll read him the total they printed; Claude's empty total stays empty until then." |
| cutoff | rerequest | "Asked again with a higher token limit (max_tokens 1024). The whole reading came back: {n} lines and a total, ready for the check." |

**Wrong moves that change:**

| Item | Route | New text and minutes |
|---|---|---|
| over / under, first reading | flag | wrong(3): "Held for Arturo. He pulled {supplier}'s paper from the file: it was their own total. That took 3 of his minutes; a 2¢ send-back would have shown the same thing." |
| misread, first reading | flag | wrong(5): "Held for Arturo. He pulled the paper: Claude {slip}. He re-keyed it by hand, where one send-back would have fixed it." |
| over / under / misread, first reading | post | wrong(6), stake: "Posted just as Claude read it. It passed the form check, but its lines add to {tape} under a {shown} total. Lina would pay {supplier} {diff} more than the goods." (under: "…{diff} less, and they'll bill the rest later"; misread: "…Claude {slip}, and the ledger now holds that.") |
| over / under, after a send-back | retry | wrong(2): "Sent back again, more firmly. The same {shown} came back a third time: that's what {supplier} printed." |
| any | overwrite | today's texts (back-door supplier), beginning "Posted with the tape's sum as the total, {tape}…" |
| agree / adjust | retry | wrong(1): "Sent back with the check's result, but nothing was wrong. The same reading came back, and {id} waited a round for nothing." |
| agree / adjust | flag | wrong(3): "Held for Arturo. He pulled the paper: it matched. Three minutes on an invoice the check had already passed." |
| smudged | retry | wrong(2): "Sent back for a number. The total came back empty again: the smudge is on the paper." |
| cutoff | retry | wrong(2): "Sent back with the parse error, at the same 120-token limit. {id} stopped in the same place again." |
| cutoff | post | wrong(6), stake: "Posted the lines that came through: {n} of {all}, and no total. {id} is in the ledger at {tape}." |
| smudged | post, with an invented total (form "required", stage 2 only) | wrong(6), stake: "Posted {id} at {total}, a total {supplier} never printed: the form made Claude write a number, and the one it wrote adds up." |

### Concept notes (pack `conceptNotes`: plain note first, exam term after)

| Concept | Title | Note (said by `people.why`) | examTerm |
|---|---|---|---|
| agree | "A reading that adds up" | "Every line rung, and the tape equals Claude's total. That's the check passing, so it posts without me. Holding these too just hands me the whole pile." | "Validate after parsing: post when the recomputed sum equals total_cents" |
| adjust | "A credit line or a one-cent line" | "Returned crates come off the bill, so they ring as minus, and a 1¢ paper bag still counts. Add every line exactly as printed and these match." | "Recompute over every line, credits included, to the cent" |
| over | "The supplier's own total is too high" | "The form check passes on a wrong total: a schema can't say a total equals its lines. From the reading alone, Claude's slip and a supplier's mistake look the same, so send it back once. Same figures back? Both totals go to Arturo." | "Schema-valid isn't correct: retry once with the validation error, then route to review with both values" |
| under | "The supplier's own total is too low" | "Lower isn't luckier: the books still don't match the goods, and they'll bill the rest later. One send-back, then both totals to Arturo." | same as over |
| misread | "Claude got a line wrong" | "Sent back with exactly what didn't add up, Claude read the scan again and fixed its own line. A vague 'try again' would likely repeat the slip." | "Retry with the validation error in the request" |
| smudged | "A total nobody can read" | "The print is a smudge, and Claude left the total empty with a reason instead of inventing one. That only works because its form allows an empty total. Get the real figure from the supplier." | "A nullable field plus a status: never force a value the source doesn't show" |
| cutoff | "A reply that ran out of room" | "Claude stopped mid-line: the importer allows 120 tokens (the small pieces Claude writes in), and a ten-line weekly order needs more. Half a reading can't be checked or posted. Ask again with a higher limit." | "stop_reason max_tokens: re-request with a higher limit; never parse a cut-off reply" (objective "2.3") |

### Readings and scene

- **Readings:** "{n} wrong totals" (bad) once there is any; "Arturo {m} min" from `day.routeMinutes` plus wrong moves' minutes; a chip "2 sent back", once there is any.
- **Scene:** `tillScene(handled, { ringing, lastTape, inHand: current.id, waiting, latest, paper: reviewing ? paperOf(lastDone) : null })`.

### Briefing and "Your job" (pack `guide.hand`)

**talk** (4 lines, 25-29 words each):
1. "Suppliers email us a scan of every invoice. Claude reads each scan into a form, and the importer posts it, which means it writes it into Lina's books." → reply "And the paper copies?"
2. "They're filed in the back. Pulling one costs me three minutes; sending a reading back to Claude costs two cents. So judge each one by what the reading shows." → reply "What went wrong before?"
3. "The old importer posted whatever fit the form. Invoice 303 went in ten dollars over its own items, and a smudged total got a number nobody printed." → reply "What's different now?"
4. "Every reading goes through the adding machine first. Ring it up, compare, and decide where it goes. A good day: what adds up posts without me." → reply "Open the adding machine"

**steps:**
1. "Read what Arturo says, how Claude's reply ended and the form check."
2. "Ring up Claude's lines (later, press Run the check), and compare the tape with Claude's total."
3. "Answer the question. The room shows where the reading went."

**goal:** "Check each of Claude's readings and decide what happens to it, using only what the reading shows."

---

## 5. Stage 2 design: "The posting card" (`TalkPlan`, Arturo; seven pages, one setting each)

**Card shape:**
```
Card = {
  form: "required" | "nullable" | "none";
  adds: "every" | "charges" | "within";
  ended: Route; blank: Route; matches: Route; mismatch: Route; stillOff: Route;
}
```
- **The starting card.** `form` "required", `adds` unset (the old importer had no check at all, so that page opens blank), `mismatch` and `stillOff` `post`: the old importer's values, where its error is felt.
- **Pre-filled from stage 1** (critic: three pages repeated stage-1 answers word for word): `ended`, `blank` and `matches` open set to the route the learner chose *right* on that kind in stage 1. They're marked "From your day at the till" and keep Arturo's one line ("On 318 you phoned Harbor Produce. Same here?"). A kind the learner never got right opens on the old importer's `post`. These pages still count, but each takes one glance. The real new decisions (form, adds, mismatch, stillOff) get the attention.
- **Page order follows a reading through the importer:** form, ended, blank, adds, matches, mismatch, stillOff.
- **The room:** each page lights its row on the posting card on the till.

**TalkPlan `words`:** run "Run a normal day on the card" · rerun "Run the day again" · next "Go to month-end close" · skip "Show the whole day" · today "The old importer" · room "On the posting card" · change "Change the card".

| # | id · name (plain) · real term · room | Arturo's line | Question | Options (`label` / `detail`); ✓ = sound | Example (`sample`) if unmet | Pointer hint |
|---|---|---|---|---|---|---|
| 1 | `form` · **The form Claude fills in** · the output schema (`output_config.format`) · "the form over the printer" | "This is the form Claude's reading has to fit. Last month a smudged total came back as a number nobody printed." | "When a total can't be read, what may Claude write in it?" | "A number, always" / "Every total must be a whole number of cents." (start) · ✓ "A number, or empty with the reason" / "The total may be empty, marked printed or unreadable." · "No total at all" / "The ledger takes the sum of Claude's lines." | smudged 318 ("An invoice you met by hand · Harbor Produce · invoice 318 · total smudged") | "Think back to invoice 318. What did Claude need to be allowed to say?" |
| 2 | `ended` · **When the reply stops early** · `stop_reason: "max_tokens"` · "the printer" | "Some replies stop partway. The importer reads how a reply ended before anything else." (pre-filled: "On {id} you asked again with a higher limit. Same here?") | "Claude's reply ended at max_tokens. What happens to it?" | "Post the lines that came through" (start) · ✓ "Ask again with a higher token limit" / "max_tokens 1024 instead of 120." · "Send it back with the parse error" / "Claude sees its broken JSON, so it can fix it." | cutoff 630 if unmet ("Claude's reply · invoice 630 · ended: max_tokens · stops …{computed cut}") | "The same request at the same limit: where would it stop?" |
| 3 | `blank` · **When Claude leaves the total empty** · `total_cents: null`, `total_status: "unreadable"` · "the suppliers' phone" | "If the form allows it, Claude leaves a total it can't read empty and says why." | "Claude's total is empty, marked unreadable. What happens?" | "Post it as it is" / "It goes in with no total." (start) · ✓ "Hold it and phone the supplier" / "They read out what they printed." · "Use the tape's sum as the total" / "The lines read fine." | — (met on day 1) | "Who knows what was printed on 318?" |
| 4 | `adds` · **How the check adds up the lines** · recompute the invariant · "the adding machine" | "The importer rings Claude's lines the way you did. How it adds them decides what counts as a match." | "How should the check add up a reading's lines?" | ✓ "Every line as printed, to the cent" / "Credits as minus, a 1¢ bag included." · "Charges only" / "Skip credits and anything under $1." · "Close enough" / "A match if within $5.00 either way." | adjust 521 if unmet ("Dairy Row · invoice 521 · milk 48.00, returned crates −6.00 · total 42.00") | "Remember 521's returned crates and 522's paper bag. What did the tape need to include?" |
| 5 | `matches` · **When the tape matches** · post on a passed check · "Lina's ledger" | "Most invoices add up. This is what happens to those." | "The tape equals Claude's total. What happens?" | ✓ "Post it as Claude read it" · "Hold it for Arturo first" / "He pulls the paper for every one." · "Send it back to double-check" / "Claude reads it again." | — | "What did Arturo say about holding the good ones?" |
| 6 | `mismatch` · **When the tape doesn't match** · retry with the validation error · "the tray back to Claude" | "It passed the form check, but the tape disagrees. From the reading you can't tell whose mistake it is." | "The tape and Claude's total disagree. What happens first?" | "Post it as Claude read it" / "It passed the form check." (start) · ✓ "Send it back with the check's result" / "2¢, and Claude is told what the tape found." · "Hold it for Arturo with both totals" / "3 of his minutes per invoice." · "Use the tape's sum as the total" / "The figure the adding machine printed." | misread 621 if unmet | "What came back when you sent 303 back? And 621?" |
| 7 | `stillOff` · **When it's still off after one send-back** · cap retries, then route to review · "the held spike" | "Claude read it again with your note, and the same figures came back." | "It's been sent back once and still doesn't match. What happens?" | "Post it as Claude read it" (start) · ✓ "Hold it for Arturo with both totals" / "Theirs stays as printed." · "Send it back again" / "Up to three more times." · "Use the tape's sum as the total" / "The figure the adding machine printed." | over 303 after a send-back | "When the same figures come back, whose figures are they?" |

**The form page shows the schema** (critic: a developer-track first mission shows almost no request code). Under the options, a small "What the importer sends" code block that changes with the selected option. Plain words lead; the code is the attached term:
```json
"total_cents":  { "type": ["integer", "null"] },
"total_status": { "type": "string", "enum": ["printed", "unreadable"] }
```
("A number, always" shows `"total_cents": { "type": "integer" }` and no status; "No total at all" shows only `"lines"`.) Every property is listed in `required`, and the objects set `"additionalProperties": false`. The caption: "Sent in output_config.format. Claude's reading must fit it."

**How the settings change the day** (`till.ts`, `playCard(card, customers)`):
- **Form.**
  - "required": a smudged reading becomes `{ total: add(read), status: "printed" }`. Claude must write a number and writes one that adds up. It matches, posts and is wrong (the invented-total text). Blame: form.
  - "none": every reading's total becomes `add(read)` with `status: "computed"`, so it always matches and posts. Over, under and misread get the `overwrite` text (back-door suppliers), implemented as `consequence(original, "overwrite")` when the route is `post` on a computed reading.
- **Adds.** "charges": only lines ≥ 100¢ count, so 521 and 522 become mismatches, get sent back, come back the same and waste a round and then Arturo. "within": `|sum − total| ≤ 500` matches, so 412 ($3.00) and 621 ($5.00) post wrong. Blame: adds.
- **Routes:** `observeKind(item, card.adds)` gives the row; `card[row]` gives the route. `runDay`'s follow loop (`kit.ts:218-228`) carries a send-back into `stillOff` or `matches`.

**Blame mapping** (`groupIssues(..., blame)`; the last action decides):
1. `form`: a smudged reading that posted an invented total, or any computed reading that posted.
2. `ended`: cutoff.
3. `blank`: smudged with form "nullable".
4. `adds`: adjust held or sent back under "charges", or a mismatch passed under "within".
5. `matches`: agree or adjust (or a fixed follow-up) sent anywhere but the ledger.
6. `mismatch`: a first mismatch not sent back.
7. `stillOff`: a retried over/under not held with both totals.

`because` is "" (the issue line names the setting, then one example's result text).

**Run says:** running "The importer is working your card. Watch the ledger and the spike." · done with misses "A normal day: {right} of {n} invoices went the right way. Each one that went wrong names the part of the card to change." · done clean "Every invoice went the right way. Month-end is the test: 32 invoices, 45 minutes of my time."

**Boards:** none.

---

## 6. Stage 3 design: "Month-end close" (`TalkDay`, Lina)

- **Limits:** Arturo 45 minutes; **spend $1.20** (was $1.00). Sending the 8 over/under readings back once adds about 16¢ to the measured 81¢. The ten-line cut-off orders add nothing per reading under the fictional flat 2¢/3¢ prices. Estimate **97¢**. Re-measure and keep about 15% headroom.
- **Person, before** (Lina, 25 words): "Month-end: 32 invoices from seven suppliers, read by Claude and run through your card. Arturo has 45 minutes for whatever it holds."
- **Plan summary** (`before.plan`): Form "number or empty" · Stops early "ask again, higher limit" · Empty total "phone" · Check "every line, to the cent" · Matches "post" · Doesn't match "send back once" · Still off "hold, both totals".
- **Guess:** "Before the close runs: which limit will your card come closest to?" `limitGuesses(limits, "Arturo's time")`: "Arturo's time · 45 minutes of holds and calls" / "The budget · $1.20 for the close". Note: "A guess, not a score. Picking one starts the close."
- **Running:** words.running "The importer is on its own with your card."; line `{id} · {supplier}: {event text}`; lines `dayLines(steps, limits, "Arturo", "wrong totals")`; skip "Skip to the close".
- **Done:**
  - **headline** when `old.wrong > 0 && mine.wrong === 0`: "The old importer put **{old.wrong}** wrong totals in Lina's ledger and left it **{old.off}** off. Your card put in none." Otherwise "Your card closed the month." Computed, never hard-coded (today's pool measured 19 and $158.15; this will change with the ten-line orders).
  - **old:** "The old importer on the same month: {wrong} wrong totals, {off} off the suppliers' papers, and {minutes} minutes of Arturo fixing them." Compute with `playCard(oldCard(), monthEnd())` in the desk so the old form applies.
  - **held** (Lina): "The month closed. What added up posted on its own, every figure a supplier printed is still as printed, and Arturo only saw what needed him."
  - **missed** (Lina): "The month didn't close. Each invoice below names the part of your card that sent it the wrong way."
  - **issues:** `groupIssues` with the blame above.
- **words:** goals "To close the month" · plan "Your card" · change "Change the card" · again "Run the close again".

---

## 7. Exam bridge

### Audit of today's `proofQuestions` (9 items, `supplier-ledger.ts:291-399`), measured

| Metric | Today | Dec-7 CCDV-F samples | Target (`exam-realism.md` §6) |
|---|---|---|---|
| Count | 9 | — | 11 after this brief |
| Median stem words | **43** | 62 | 55–85 |
| Mean option words | **13.9** | 24.5 | 18–28, even within ±20% |
| Correct option strictly longest | **8 of 9** | — | never systematically |
| Key positions | b ×6, c ×2, a ×1 | — | balanced |
| `proofPerDay` | unset (2) | — | **3** |

All keys are right against [SO] and [SR]. Issues: q-schema-valid and q-reconcile duplicate each other; q-retry-limit's rationale d cites an `end_turn` the stem never gives; several distractors are silly; enum casing, unsupported keywords, refusals and a forcing schema are missing.

### Rewrite rules applied (critic round 1)

- **Every option, key included, carries one reason clause** ("because…", "since…", "so…"). Picking "the option without a reason" no longer works.
- **Length:** the key is never strictly the longest. Ties are allowed. Word counts are in brackets after each option.
- **Keys:** a ×3, b ×3, c ×3, d ×2. "Hold for a person" is the key in 4 of 11 (q-schema-valid, q-retry-limit, q-unreadable, q-pipeline as its last step). q-refund ("hold after retry", a third copy) is replaced by q-refusal.
- **Explanations** use the docs' framing ("in most cases"; §2).

### The 11 items (full copy)

1. **q-schema-valid** (over, 6.3) · key **a**
   - **Stem** (75): "Juniper Kitchen's importer sends each emailed invoice scan to Claude with output_config.format and an invoice schema. For Dairy Row's invoice 303 the reply passes schema validation and ends with stop_reason "end_turn": lines of 7900 and 2100 cents, total_cents 11000. The importer's check sent it back once with "lines add to 10000, total_cents says 11000", and the same figures came back. Policy says a printed total is never replaced. What should the importer do with 303?"
   - **a ✓** Hold 303 unposted with both figures, 11000 printed and 10000 from its lines, because an unchanged second reading points to the supplier's own total. (24)
   - **b** Post 303 at 11000 as extracted, because the reply passed schema validation and its end_turn shows the extraction finished without problems. (21) *(D5: validity and completeness aren't arithmetic)*
   - **c** Post 303 at 10000 computed from its lines, since both readings agree on the lines, and keep the printed 11000 in an audit log. (24) *(D7: overwrites the source)*
   - **d** Send 303 back a second time with a firmer instruction that total_cents must equal the line sum, so Claude corrects the total. (22) *(a faithful reading can't change what was printed)*
   - **Explanation:** "Structured outputs make a finished reply fit the schema in most cases, but no schema says a total equals its lines. Recompute the sum in code. When one informed retry returns the same values, the mismatch is in the source: keep the printed value and route both figures to a person."
2. **q-refusal** (new, replaces q-refund; cutoff concept, **2.3**) · key **c**
   - **Stem** (72): "An importer parses the text of every structured-output reply as an invoice and posts it. A scan from a new supplier comes back with HTTP 200 and stop_reason "refusal"; the text is a short message, not the invoice schema, and the parser throws. The team wants every other invoice to keep posting automatically and never wants a reply that doesn't match the schema to reach the ledger. What should the importer change?"
   - **a** Wrap the parser in a try/except that skips any reply that fails to parse, since a skipped invoice can't put a wrong total in the ledger. (26) *(D9 fail-silent: the invoice vanishes)*
   - **b** Resend the same request to the same model with the parse error appended, so Claude sees that its reply broke the schema and corrects it. (25) *(treats a refusal as malformed output)*
   - **c ✓** Check stop_reason before parsing, and on "refusal" read stop_details and retry on another model, holding the invoice for a person if that fails. (23)
   - **d** Move the extraction to strict tool use, since a strict tool's input always matches its schema, even when Claude declines the request. (22) *([SO]: Claude "maintains its safety… even when using structured outputs"; the refusal "takes precedence over schema constraints")*
   - **Explanation:** "A refusal comes back as a normal 200 with stop_reason "refusal", and its output might not match your schema. Check stop_reason before parsing; the docs suggest reading stop_details and retrying on a fallback model." Sources: [SO] "Refusals", [SR].
3. **q-retry-feedback** (misread, 6.3) · key **d**
   - **Stem** (67): "Coast Fish's invoice 621 lists cod at 2700 cents, mussels at 980 and a 500-cent delivery fee, and prints a total of 4180. Claude's structured reply lists only the cod and mussels, with total_cents 4180 and stop_reason "end_turn". The importer's check fails because the two lines add to 3680. The team allows one retry per invoice before a person is involved. What should that retry request contain?"
   - **a** The same request again, unchanged, because sampling may lead Claude to read the scanned invoice differently on a second, independent try. (21) *(blind retry)*
   - **b** The same request with max_tokens raised from 120 to 1024, so the reply has room to include every line it found. (21) *(nothing was cut off: end_turn)*
   - **c** The same request plus an instruction to set total_cents to whatever its lines add up to, so the importer's check passes. (21) *(hides the miss, loses the printed value)*
   - **d ✓** The original request plus Claude's reply and the failed check, 3680 against 4180, so Claude knows exactly what to look for. (21)
   - **Explanation:** "A retry that says what failed gives Claude something to look for; an unchanged retry may repeat the slip. Cap it, then involve a person." (General practice / exam-guide pattern, §2 #10.)
4. **q-retry-limit** (over, 6.3) · key **b**
   - **Stem** (73): "An invoice importer recomputes each reading's line sum and compares it with total_cents. On a mismatch its loop resends the request with the validation error, up to five times. Logs for one month show that misread lines were fixed on the first resend every time, while supplier invoices whose own printed totals were wrong came back unchanged all five times, adding cost and delay. Which change to the loop is the best fix?"
   - **a** Keep five resends but add exponential backoff between them, so that a transient issue has time to clear before the next attempt. (22) *(backoff is for transient errors)*
   - **b ✓** Allow one resend with the validation error, then hold a still-mismatched reading with both figures, because an unchanged reply means the source disagrees. (23)
   - **c** Drop resends and post the recomputed line sum as the total whenever the check fails, logging the printed figure so nothing is lost. (23) *(D7, and it loses the misread fixes)*
   - **d** Raise max_tokens on every resend, so that Claude has more room to reconsider the totals before it returns the same reading again. (22) *(nothing was cut off)*
5. **q-max-tokens** (cutoff, **2.3**) · key **b**
   - **Stem** (56): "Dairy Row's weekly order, invoice 630, has ten lines. The importer requests structured output with max_tokens 120, and Claude's reply stops partway through the line items, mid-field, with stop_reason "max_tokens". JSON parsing fails. A teammate proposes closing the open brackets so the complete lines parse, and posting those now. What should the importer do with 630?"
   - **a** Close the open brackets and post the complete lines now, so the order isn't delayed, then add the missing lines by hand after review. (24) *(the repaired record is wrong)*
   - **b ✓** Treat the reply as unfinished because its stop_reason is max_tokens, request it again with a higher limit, then run the usual sum check. (23)
   - **c** Send it back with the parse error at the same max_tokens, so Claude sees the JSON failed and writes a shorter, complete reply. (23) *(the same request at the same limit stops in the same place)*
   - **d** Hold it for the bookkeeper to key in from the paper copy, since a person checks any reply that fails to parse. (22) *(a plausible house rule, but the cause is the limit and the fix is cheap)*
   - The first draft's sentence "Two-line invoices… always finish well inside the limit" is removed: it gave the cause away and was wrong (§2 #9).
6. **q-unreadable** (smudged, 6.3) · key **c**
   - **Stem** (66): "Harbor Produce's invoice 318 has a smudged printed total; its two lines add to 4050 cents. The schema allows total_cents to be an integer or null, with a total_status of "printed" or "unreadable". Claude's reply returns total_cents null and total_status "unreadable", with stop_reason "end_turn". Last month a different importer posted a total no supplier had printed, and the auditors flagged it. What should happen to 318?"
   - **a** Post 318 at 4050, the sum of its lines, as the invoice total, since the lines are legible and a note can record the smudge. (25) *(a computed value stands in for the source)*
   - **b** Send 318 back with an instruction to return a number for total_cents, since the schema allows an integer in that field anyway. (22) *(invites a guess)*
   - **c ✓** Keep total_cents null and hold 318 off the ledger, then ask Harbor Produce for their printed figure, because only they know it. (22)
   - **d** Post 318 at zero for now so the books close on time, since a zero is easy to spot and correct when someone checks later. (25) *(D9)*
7. **q-credit** (adjust, 6.3) · key **d**
   - **Stem** (65): "The importer's check must pass invoice 521 (milk 4800 cents, returned crates credit −600, printed 4200) and invoice 522 (semolina 1999 cents, a 1-cent paper bag, printed 2000). It must still fail invoice 303, whose lines add to 10000 cents while total_cents is 11000. The current check skips lines under one dollar and holds both 521 and 522 for review. Which check should replace it?"
   - **a** Compare the sum of the lines' absolute values with total_cents, since a credit is still money that moved on the invoice. (21) *(521 sums to 5400 and fails; the same error as misread 622)*
   - **b** Pass any reading whose line sum is within 1000 cents of total_cents, so small credits and rounding on invoices are absorbed. (21) *(tolerance: 303 passes)*
   - **c** Pass any reading whose total_cents is a positive integer that the schema validated, since the bookkeeper reconciles the arithmetic separately each week. (22) *(D5: a type check)*
   - **d ✓** Sum every line as printed, credits negative, and require the sum to equal total_cents exactly, since any gap is a real error. (22)
8. **q-pipeline** (agree, 6.3) · key **a**
   - **Stem** (65): "A restaurant's old importer posted every reading Claude returned as long as the JSON parsed. In one month that put 19 wrong totals in the ledger: cut-off replies, supplier totals that disagreed with their own lines, and a smudged total filled in with a guess. The owner wants invoices that add up to keep posting with no one involved. Which posting pipeline meets that goal?"
   - **a ✓** Check stop_reason, recompute the sum against total_cents, post on a match, resend once with the error and then hold, so a person sees only disagreements. (25)
   - **b** Send every reading to the bookkeeper to approve before it posts, so that nothing reaches the ledger without a person checking it first. (23) *(D10 over-gating)*
   - **c** Add a confidence field to the schema and post whenever Claude reports a confidence above 0.9 for the total, since low confidence marks the risky ones. (26) *(D2 self-assessment)*
   - **d** Request every invoice twice and post whenever the two readings agree on every line and the total, since agreement shows both are right. (23) *(consistency isn't arithmetic)*
9. **q-schema-check** (rewritten; adjust, 6.3) · key **c**
   - **Stem** (58): "After a reading posted a delivery fee as −500 cents, a developer adds "minimum": 0 to every amount_cents in the raw output_config.format schema sent to the API. Every request now fails with a 400 before Claude replies. Dairy Row's invoices also carry returned-crate credits, such as −600, that must post as negative lines. What should the developer do?"
   - **a** Keep the keyword and set strict to true on the request, so the grammar enforces the minimum every time Claude writes an amount_cents value. (24) *(`strict` is a tool-definition field; the keyword is unsupported)*
   - **b** Keep the keyword but pass the schema through the SDK's parse helper instead, so the helper enforces the minimum on every amount_cents value. (23) *(the helper removes it from the sent schema and validates afterwards, which would reject every credit)*
   - **c ✓** Remove the keyword; after parsing, hold any negative amount on a line not marked as a credit, since code can tell credits apart. (23)
   - **d** Replace the keyword with a system-prompt rule that amounts are never negative, so Claude stops writing a minus sign on any line it extracts. (24) *(D1, and it breaks credits)*
   - **Explanation:** "On the raw API path, numerical constraints such as minimum aren't supported, and the request returns a 400. Most SDK helpers instead remove the constraint, add it to the field's description and validate the reply afterwards, which here would reject every credit line. Keep the schema to structure; check signs and sums in code." Source: [SO] (quotes in §2 #22).
10. **q-enum-case** (smudged, 6.3) · key **b**
    - **Stem** (63): "The invoice schema's total_status enum is ["printed", "not readable"]. The importer holds a reading when total_status === "not readable" and otherwise posts total_cents. One morning a smudged invoice posted with an empty total: the request succeeded with stop_reason "end_turn" and no error, but total_status read "not Readable". Nothing about the request or the schema had changed. Which fix stops this from happening again?"
    - **a** Add a line to the prompt telling Claude to write enum values in lowercase, so it copies them exactly as they appear in the schema. (25) *(D1)*
    - **b ✓** Compare total_status case-insensitively and hold any value it doesn't recognise, because enum capitalization isn't guaranteed on a normal reply. (19)
    - **c** Switch the extraction from output_config.format to a strict tool, because a strict tool's input always matches the enum's exact casing. (20) *([SO]: "This applies to both JSON outputs and strict tool use")*
    - **d** Retry any reply whose total_status isn't an exact match until one comes back in the expected casing, so only clean values post. (22) *(D9)*
    - **Explanation:** "Structured outputs don't guarantee the capitalization of enum values; a reply can differ only in case, usually after a space, and still complete normally with no error. Compare case-insensitively, and never let an unrecognised value fall through to post."
11. **q-required-total** (smudged, 6.3) · key **a**
    - **Stem** (67): "An importer's schema marks total_cents as a required integer, and the prompt says "never guess a total". Each month two or three smudged invoices post with totals their suppliers never printed; each invented total equals the line sum, so the importer's sum check passes them. The replies validate and end with end_turn. Smudged invoices must reach a person with no number filled in. Which change does that?"
    - **a ✓** Make total_cents integer-or-null with a total_status of printed or unreadable, and hold unreadable ones, so no number is forced. (19)
    - **b** Strengthen the prompt with capital letters and an example, so Claude refuses to write a total whenever the print is unclear. (21) *(the grammar still requires an integer)*
    - **c** Move the extraction to the most capable model, since it reads smudged print better and so has less reason to invent a total. (23) *(D6)*
    - **d** Add a confidence field to the schema and hold any reading whose total confidence is below 0.8, since guesses come with low confidence. (23) *(D2)*

Drafted counts (recount in `scripts/check-till.cjs`): stems median 66 words, options mean 22.6, the key never strictly longest. Set `proofPerDay: 3`; `examSkills` picks the least-seen first (`engine.ts:175`), so four days cover every item.

---

## 8. Implementation notes

### Files to touch

- **`components/till-desk.tsx`**
  - Add the `talkLayout()` branch (pattern `night-watch-desk.tsx:80-92`) with `data-dock="talk"`. Keep the old panel under `?work=panel`.
  - `TalkTill`: the `HandStory` built with `useMemo` over `rung` and `totalled`, plus `<TillWork>` (hand-ring for the first two readings of day 1, then "Run the check ∗"; the tape line with two numbers and no verdict; `RoomChoices`).
  - `TalkCard`: `TalkPlan`, seven pages, with `Choices` for `form` and `adds`, the schema snippet on `form`, and the three stage-1 pre-fills.
  - `TalkClose`: `TalkDay`.
  - `skillCopy = { december: { "6.3": "6.3", "2.3": "2.1" }, practise, rule }`. practise: agree "a reading that adds up"; adjust "a reading with a credit"; over "a supplier total that's too high"; under "a supplier total that's too low"; misread "a reading with a wrong line"; smudged "a total nobody can read"; cutoff "a reply that ran out of room". rule: the `rightRule` table.
  - The supplier's copy component (`till-desk.tsx:88-91`) is not shown in the talk layout before the move.
- **`lib/missions/packs/supplier-ledger.ts`**
  - `room: "Bookkeeping counter"`.
  - `Reading.retried?: boolean`.
  - `Kind = "matches" | "mismatch" | "stillOff" | "blank" | "cutoff"`; `kindOf = (item) => observeKind(item, "every")`.
  - `correctRoute`: over/under → `item.retried ? "flag" : "retry"`.
  - **The weekly orders.** Replace `invoices.long` with five ten-line invoices. 630 as measured: Dairy Row: milk, 40 L 3200; butter, 3 kg 2700; cream, 6 L 1050; yogurt, 6 tubs 1500; eggs, 4 trays 1200; crème fraîche, 2 L 900; mascarpone, 2 kg 1600; ricotta, 2 kg 1100; parmesan, 1 kg 2400; returned crates (credit) −450; printed **15200**. Do the same for 628, 629, 631 and 632 (ten lines each, one of them with a credit, printed = sum).
  - **`cutoffOf` computes the cut.** `const LIMIT = 120, CHARS_PER_TOKEN = 3.5 /* replace with the measured ratio, §2 #9 */`. Build `json = JSON.stringify({ lines, total_cents, total_status })` in the "More details" form. `at = Math.round(LIMIT * CHARS_PER_TOKEN)`. `read` = the lines whose serialized object ends at or before `at`; `cut = json.slice(at - 24, at)`. At 3.5 for 630 this gives 7 complete lines and `…ta, 2 kg","amount_cents"`. Add a check that every short invoice's JSON is under `LIMIT * 3.0` characters and every long one over `LIMIT * 4.0`.
  - `consequence`: the §4 texts; retry right on a first over/under with `follow: { ...faithful(invoice, "sent back once"), retried: true }`; misread follow-ups get `retried: true`; token wording stays at 120.
  - `conceptNotes` per §4 (cutoff objective "2.3"); `copy.unlock.cutoff`: "New today: weekly orders, ten lines each."
  - `rules.kinds`: `matches` (sample agree 0), `mismatch` (misread 0), `stillOff` (over 0 retried), `blank` (smudged 0), `cutoff` (cutoff 0).
  - `objectives: ["6.3", "2.3"]`; `content.proofPerDay = 3`; proof questions per §7.
  - `day.limits.spendCents = 120`.
  - Delete `handOver` (the courier lines contradict the emailed scans). `tickets` and `day()` pass `line: ""`, or Arturo's §4 line where the old panel needs one.
  - `guide.hand` per §4. `guide.setup` talk: "At month-end I can't check every reading myself. The importer follows this card: what Claude may write, how the check adds, and where each reading goes." / "Some rows start as you played them at the till; the rest start the way the old importer had it. Then a normal day runs on it."
  - **Importer notes** (`importerNotes`): "Suppliers email a scan of each invoice. The importer sends it to Claude with the invoice schema and allows 120 tokens per reply. Claude's JSON holds the lines, total_cents and total_status; the response says how Claude stopped (stop_reason). Paper copies are filed in the back." `copy.howto`: "Run the check on each reading, compare the tape with Claude's total, then decide where it goes."
- **`lib/missions/till.ts`**
  - `observeKind(item, adds)`: never reads `invoice.lines` or `invoice.printed`. `max_tokens` → cutoff; `total === null` → blank; the sum by `adds` equals the total (or is within 500 for "within") → matches; else `retried ? "stillOff" : "mismatch"`.
  - `Card` with `form` and `adds`; `cardComplete`; `oldCard()`; `startCard(stage1Moves)` (the pre-fills); `soundCard()`.
  - `playCard(card, customers, limits)`: transforms readings by `form`, then runs `runDay` on a pack clone whose `rules.kindOf` is `(item) => observeKind(item, card.adds)` and whose `consequence` maps `post` on a computed reading to `overwrite`.
  - `answersFor(item)`: the §4 groups (A and B identical). `blameOf(step, card)`. `effectOf`: an invented total on `post` gives a red ledger line.
  - `TillScene` gains `ringing`, `latest`, `paper` and `card`. Keep `actionsFor` and `promptFor` for the old panel.
- **`lib/scene/till-room.ts`**: `tillPoint` (with the phone at y 2.25 and the file point), the "PAPER COPIES" box file, `focus`/`zoom`, the paper card, the posting-card easel, `drivesResidents` with Arturo (including the walk to the file on flag) and Lina scripted (§3). The builder takes `residents`. Update the header comment: the scans are emailed, paper copies are filed on the shelves, and the room's people work.
- **`lib/scene/portrait-looks.ts`**: add `arturo` and pass it in the speaker and the interview (`mission-experiences.ts:243`). Suggested: short hair, `top: "#4f6b7a"`, cardigan, reading glasses.
- **`lib/glossary/claude.ts`**: make sure "tokens", "parse error", "importer" (local term) and "post (to a ledger)" have peek entries, since they show up in answer details through `Glossed`.
- **`lib/claude/orientations/batch-d.ts:64-71`**: keep the text; trim the terms per §2 #17.
- **`lib/claude/mission-experiences.ts:244`**: replace the "extract-invoice.ts notes" wording. Also check the interviews for any "driver brings the copy" line and change it to the emailed scan.
- **`scripts/check-till.cjs`**:
  - `observeKind` never reads `invoice.lines` or `invoice.printed`.
  - Every reading's right route is among `answersFor` (3 per reading), and the right label is never strictly the longest. Groups A and B return the same labels.
  - Every short reading's JSON is under `LIMIT × 3.0` characters and every long one over `LIMIT × 4.0`; the computed `read` of a cut-off reading has fewer lines than its invoice.
  - The sound card holds month-end within $1.20 and 45 minutes; the old card fails; every single change to the sound card fails the normal day *or* month-end, and blame names the changed setting.
  - Over/under follow-ups come back `retried` with the same figures; misread follow-ups match.
  - Every proof option has a reason clause and no key is strictly the longest.

### What the shared kit needs

1. **Nothing new in `TalkHand`.** The gated answers, the ring row and the tape line all live in the desk's `custom` (`talk-hand.tsx:52`). `RoomChoices` renders only after the check, so the room labels appear only then.
2. **`TalkPlan` blank detection** (`plan-layouts.tsx`, `findIndex(({ picked, custom }) => !picked && !custom)`). Plain options on every page, `picked: ""` for `adds` on the starting card. Pre-filled pages pass `picked` set, so the first blank page is `adds`. Check that the plan opens on page 1 (`form`) anyway: the opening page must be the first page, not the first blank one. If it opens on the first blank one, pass an explicit start index.
3. **The old run in `workDay`.** Compute stage 3's "old" through `playCard(oldCard(), …)` in the desk if `workDay` uses `replacedRules` only.

### Risks

- **Saved cards from the old form** are keyed by concept, so `rulesComplete` fails for returning players. Detect an old-shape card and open stage 2 on `startCard(...)`, with Arturo's first line: "The card changed: it now has a row for each thing the importer can actually see."
- **The box after the check** grows by about 45 words (the answers). Check both states at 1440 × 900: no scroll, and the box mustn't cover the counter.
- **The phone and the file** may fall outside the counter framing. Check both. If one is outside, focus there only for the move that uses it.
- **Group E's two places** (tray, printer) are far apart, and the flag marker is dropped on that group. Check the printer label doesn't overlap the machine at x 0.95.
- **The token ratio** is an estimate until measured (§2 #9). The ten-line design holds for any ratio from 3.0 to 4.0. If the measured ratio falls outside that range, change `LIMIT`, not the invoices.
- **Ten-line follow-ups** (the full reading after a fresh request) are rung by the importer, never by hand. If a cut-off reading somehow comes up among the first two of day 1 (it can't today: cutoff unlocks on day 3), auto-ring it anyway.
- **Spend** is an estimate (97¢). Re-measure and keep about 15% headroom; old-importer numbers stay computed.
- **"Hold it for Arturo" on a first mismatch is wrong.** It now costs 3 minutes, says why, and the trade is stated three times before (briefing, answer detail, hint 2). Playtest whether it still feels unfair. If it does, keep it wrong but say "Right outcome, wrong price" in the result's first words.
- **Night-freight overlap.** `night-freight.md` has its own cutoff kind (a batch result that succeeded with `max_tokens`). Keep this one as the first, plain one.

### Word-count targets (everything in the box except the top row)

| Screen | Target | Estimate from the copy above |
|---|---|---|
| Stage 1, before the check | ≤ 85 | ~72: Arturo 16, box 17 (kind 7, headline 3, two facts 7), question 10, skill + hint 12, ring row 4 + keys (hand) or one key + 9-word note (auto), muted line 6 |
| Stage 1, after the check | ≤ 110 | ~108: the tape line is 7 words; 3 answers × (8 label + 9 detail + 2 place) = 57 |
| Stage 1, result | ≤ 90 | ~65–90: "You chose…" 9, consequence 20–30, reveal 12, rule 15, skill tag 9, Continue 2 |
| Stage 2, a page | ≤ 100 | ~75–95; the form page adds the 2-line snippet (~12 tokens of code), so trim its Arturo line if over |
| Stage 2, run done | ≤ 110 | grouped issues, at most 3 shown |
| Stage 3, before | ≤ 120 | Lina 25, plan 7 × 4, goals 4 × 6, guess 2 × 8 |
| Stage 3, done (held) | ≤ 90 | headline 21, lines ~12, old line 22, guess line 12, Lina 26 |

---

## 9. As built (2026-11-29, conversion session)

Deviations from §3–§8, each for a reason found while building:
- **The paper copies** sit in the first bin of the receiving shelves (a "PAPER COPIES" label and a paper edge on bin 1, point (1.48, 1.62, −3.9)). A new box at (1.30, 1.35, −4.10) would have cut through that bin (`room-scenes.ts` receiving: bins from x 1.2 at shelf level 0.92).
- **The posting-card easel** stands at (2.17, T + .34, −2.36), between the spike and the till body. At (2.6, T + .55, −2.45) the till display would have hidden its lower half.
- **Two answer labels lengthened** so the right answer is never strictly the longest in characters as well as words: group A/B "No, hold it for Arturo to check it by hand"; group E "No, send it back with the JSON parse error". Details in A/B and the E retry were trimmed to keep the after-check box shorter.
- **q-refusal's key** now carries a reason clause like every other option ("…so a person sees it only if that fails too").
- **Orientation terms:** max_tokens and tokens were left out of the trimmed list, because `check-orientation.cjs` reads the mission's text from the old lab and casework sources, where they don't occur.
- **The old importer at month-end** (computed): 19 wrong totals, $55.10 off. That's less than v1's $158.15, because the forced totals on smudged invoices equal their line sums.
- **The misread reveal** fires at the end of its chain too (the fixed reading carries `origin: "misread"`).
- **Stage 3's old importer** is `playCard(oldRunnable(), monthEnd())` in the desk. The run saved for city impact still takes its baseline from `workDay` (`replacedRules` on the pack, with no form applied).
- **`CHARS_PER_TOKEN` is still 3.5 and unmeasured.** `check-till.cjs` asserts the ten-line readings exceed `LIMIT × 4.0` characters and the short ones stay under `LIMIT × 3.0`.

## 10. Play-test (2026-11-29, browser at 1440 × 900 and 375 × 812)

Fixed in this mission's files:
- **Camera lagged one move behind.** `till-room.ts` worked out `focus` inside `update()`, but the renderer reads it right after a scene is applied, so it got the previous value (the first reading never framed, moves never followed). `focus` is now computed from the scene and the clock when read. Stage 2 aims slightly in front of the counter so the counter clears the centred box.
- **Duplicate React key** on the day-done screen: the over and under rules were the same sentence. Under now has its own rule.
- **A quick second ring was lost** (`setRung([...rung, i])` from a stale closure); now a functional update.
- **"…posts without Arturo" said by Arturo.** Rules are now neutral; misses use short desk-local `missNote`s (the pack's concept notes stay for the older panel).
- **The result said the same thing twice**: a hold after a send-back named both totals and then the reveal repeated them; a wrong hold said "it was their own total" and the reveal said it again; a phone call also "pulled the paper". The reveal is skipped on those, and reads "The paper copy, from the file: …".
- **"That took 3 of his minutes" while the readings showed 6** (route 3 + wrong 3). The texts no longer state a number.
- **Box scrolled with both hints open** (595–632 / 592 px). Arturo's line is one line (the box already names invoice and supplier), hints are one line each, the tape line is tighter, the cut-off details shorter and the tape-line chip dropped. Now no stage-1 screen scrolls, cut-off with both hints included.
- **Stage 3 headline broke into columns** (`<strong>` children of a flex row); wrapped in one span. The old-importer line no longer repeats the headline's totals.
- **Stage 2 room pointers named things that do nothing in stage 2** ("the form over the printer"); they now name the lit row of the posting card. The ended page explains tokens; the form page no longer breaks "(output_config.format)" across lines.

Measured after the fixes (words in the box minus the top row, kit lines included):
- Stage 1: before the check 69–84; after it 122–142; both hints open 153–169; result 97–135. No scroll. Room labels: four per reading, none overlapping, none under the box or off screen.
- Stage 2 pages: about 105–138 (the page row and kit lines are about 44 more). No scroll. Run done 43 (clean) / 90 (one blamed setting).
- Stage 3: before 106; done 123 including the kit's progress card. No scroll.
- Phone: no horizontal overflow. Stage 1 after the check and stage 2 scroll inside the sheet (kit layout).

Still open:
- Stage-1 words after the check stay above the ~110 target; about 25 of them are kit lines (exam-skill line, hint row, place chips, "n of 5 done").
- The posting-card easel is too small to read at 1440 × 900 (its rows are about 5 px tall); the lit row is visible only as colour.

## 11. Critic round 2 (2026-11-29)

Fixed:
- **The procedure contradicted the key.** The Ledger procedure now says: post what adds up; send a first disagreement back to Claude once, with what the check found; if the same figures come back, it goes to staff with both totals; an illegible total goes to staff, who ask the supplier; never replace the printed figure. It is the first paper under "The rules and Claude's JSON" (formerly "More details"). A one-line "Lina's rule" sits in the box on every reading that has a total. Each stage-1 answer detail now starts with its cost: free, 3 of Arturo's minutes, or 2¢.
- **Stale interviews and arrival line** (302/303/318 "this week"). 303 is now last month's old-importer failure, and Arturo describes today's batch and the adding machine.
- **Stage 2 said "you haven't met this".** The desk remembers what this visit met and got right at the till, practice days included. Pages name the invoice ("From your day at the till: on 631 you asked again…"), and the sample shows only for kinds never met. The "1¢ bag" wording is now general.
- **The 6.3 chip gave the rules away.** Each concept's `examTerm` now describes the situation rather than stating a rule. The rules come after moves and in the recap.
- **The recap listed kinds not met.** The stage-1 `rule` copy returns a rule only for concepts met today. The primer falls back to the lesson's rule.
- **No next-stage button on practice or later days.** A bar in the desk offers "Next: fill in the posting card" on the day-done screen when the kit's own button is absent (CSS `:has`). "Tomorrow will show if it stuck" is gone.
- **Cut-offs always rewarded "raise the limit".** New item q-stream-cutoff: a lenient parser runs at content_block_stop. The key reads stop_reason from message_delta and waits for message_stop; "raise max_tokens" is the distractor. The cutoff note says detection comes first and a bigger limit only mitigates.
- **q-pipeline key** now branches on stop_reason first and re-requests max_tokens replies.
- **q-retry-limit** gives raw evidence: 212 mismatches, 81 fixed on resend 1 and none after, plus costs. Its distractors are real mechanisms: a bigger model, review everything, and a confidence stop.
- **Retry wording.** The send-back now says "re-read both from the scan, exactly as printed". The over/under notes and the still-off "more firmly" result contrast it with asking Claude to make the figures agree.
- **Groups answerable by word-matching.** Every cut-off answer now names max_tokens. The empty-total set offers "send it back once with the check's result" as the tempting retry.
- **Free-text fallback.** q-unreadable (strawman distractors, overlapped q-required-total) is replaced by q-fallback. Its setup is an older model path without output_config.format, and the key is tolerant extraction, then the schema and sum checks, holding the reading on failure.
- **Polish:**
  - The chips are split into Claude ¢, Arturo's minutes on holds, and fixing misses.
  - The stage-2 run says "the spike where Arturo's held invoices pile up".
  - The ∗ is dropped.
  - The first reading of every day and the first credit reading are rung by hand.
  - The form page line no longer carries the moral.
  - The "The old importer" chip is renamed "Set now".
  - Group E's reason moved to the result.
  - q-credit is now a parseFloat/integer-cents defensive-parsing item.
  - q-retry-feedback's distractors are now a prompt rule and a bigger model.
  - Repeated distractors are varied: pipeline c → temperature 0; refusal d → prompt rule; required-total d → hold totals equal to the line sum.
  - The q-refusal premise is now generic.

Not changed:
- **Header chips.** They show v1.1 codes only when the learner's guide is v1.1. `currentGuide` already switches them to the December codes (6.3, 2.1) through the crosswalk.
- **q-refusal keeps the `cutoff` concept.** Concepts are the pack's seven kinds. Its lesson link follows its objective (2.3, December 2.1, stop reasons), and the tag only schedules it on stop-reason days.
- **Day-done score units and the phone sheet** are kit layout (see below).

Not verified in a browser: tabs_create failed every time this round. The dev server serves the new desk chunk (200, new strings present), and all checks pass.

## Shared edits

Not applied: they are in files this session doesn't own.
1. `components/missions/talk-hand.tsx` / `work-layouts.tsx`: `HandStory.intro` reaches `WorkModel.intro`, but `TalkWork` never renders it, so this desk's intro line is set and not shown. Either render it above the first item of the first day, or drop the field.
2. `components/missions/mission-frame.tsx` `workDay`: let a desk pass its own old-system play (for example `old?: (customers, limits) => DayResult`). The saved run's baseline could then use the old importer's form ("a number, always").
3. `lib/glossary/work/*`: there is no entry for "post" or "posting" in the bookkeeping sense. Grep the mission corpus first, because "post" collides with HTTP POST and posting a message. The desk explains it in words instead ("posts it (writes it into the books)").
4. `lib/glossary/claude.ts` `structured-outputs`: "so your code can read it reliably" could add the docs' "in most cases" (refusals, max_tokens and enum casing are the exceptions). It's a shared entry, so it's left as is.
5. `TalkHand` day-done screen (`work-layouts.tsx`): with a question open it scrolls at 1440 × 900 (846 / 718 px); the right column's four long options are most of it.
6. `TalkPlan` on a phone: the seven page names fill the sheet, so Arturo's line and the question start below the fold (1024 / 583 px). A compact page picker (a select, or a "1 of 7" stepper) would fix it for every desk.
7. `TalkHand` (talk-hand.tsx): `next` shows only on the first counted day (`hand.firstCounted`). Offer it whenever the next stage is open (for example `story.nextOpen`); this desk works around it with a CSS-gated bar.
8. `TalkHand` day-done: "You handled N of M right" counts invoices while the recap counts decisions (follow-ups included), so the numbers disagree. Use one unit, and say which.
9. `lib/claude/cases/developer.ts` supplier-invoices `station: "Invoice terminal"`: the conversation ends "Go to the invoice terminal"; it should name the adding machine (or the bookkeeping counter).
10. Phone layout of the talk box: after a move the sheet covers the room; collapsing the box to the tape and answers, or lowering the sheet after a move, is kit work.
11. Room labels during a stage-2 run: TalkPlan has no way to pin places in the room while the day plays ("Lina's ledger", "Held for Arturo").

**Integrator, 2026-11-29.** Applied: 9 (station renamed "Adding machine" in `lib/claude/cases/developer.ts`), 4 (structured-outputs entry now says "in most cases" and names refusal and max_tokens). Deferred to the orchestrator: 1, 2, 5–8, 10, 11 (kit behaviour across every TalkHand/TalkPlan desk); 3 ("post" collides with HTTP POST).
