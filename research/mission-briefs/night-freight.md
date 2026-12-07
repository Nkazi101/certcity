# Conversion brief: night-freight ("Repair the overnight archive import")

Mission id `vendor-batch-api`, track developer-foundations (CCDV-F), scene shape `freight`. Desk `components/freight-desk.tsx`, pack `lib/missions/packs/night-freight.ts`, logic `lib/missions/night-freight.ts`, room `lib/scene/freight-room.ts` (registered as `freight` in `lib/scene/mission-rooms.ts`). The interior kind is `market` (`lib/claude/mission-experiences.ts` L155), so the two residents you can talk to are Inez Vega (market manager) and Dev Shah (integration engineer). Today they run the generic `pack` / `general` work loop (`lib/scene/mission-interior.ts` L510–511). The pathway puts this mission after `supplier-invoices` (`lib/claude/role-missions.ts` L109–110, `requires: ["supplier-invoices", …]`).

Prepared 2026-11-29 from a read of the files above, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/cutting-table-evaluation.md` and `research/exam-realism.md`. Nothing here was checked in the browser. The stage 2 and 3 numbers in the first draft came from running the pack's own logic (`playNight`, `tallyEvents`) with the transpile approach in `scripts/check-freight.cjs`. The changes in this revision (one crate per request, the new compositions) need a fresh run; §8 says what to assert.

**Revision 2 (same day), after review.** Every blocking point and fact dispute was accepted after re-checking the docs. What changed: the night `short` defect is gone and `cutoff` is now only the batch-specific lesson (§1, §4); the "returned" kind is recast so the importer's positional rule is what's about to happen (§4); the third Family S answer says "fix the request" for both kinds; the slash-label outcome is softened everywhere to "the truck wouldn't take it"; plain definitions of cache, cache mark, tokens and stop_reason at first contact; one crate = one request = one label = one row in every stage (48 crates on the big night); the `stream` option and the cutoff-vs-max_tokens double teaching are out of the stage 2 check page; the exam keys and stems the reviewer disputed are rewritten (§7). Partly adopted or rejected suggestions are marked "Rejected critique" where they occur.

---

## 1. Value verdict: **ok** (strong once converted and trimmed)

### The one mapping the learner keeps all the way through

**One crate is one request. Its label is that request's `custom_id`. Each label names exactly one row on the shelf.** Stage 1, stage 2 and the 60-record night all use this mapping. The old big night packed two orders per crate (`night()` L566–571, "48 archive rows in 24 crates"); that goes (§6).

### What it trains

| Pack code (guide v1.1) | v1.1 objective name | December 7 code | December objective name | Kinds (after this brief) |
|---|---|---|---|---|
| 2.3 | Handle Claude API mechanics | **2.1** | Apply Messages API mechanics | counter, archive, label, returned (moved from 2.4, see below), cutoff (new) |
| 2.4 | Apply software engineering fundamentals | **2.4** | Build resilient integrations | retry, invalid |
| 5.4 | Manage cost and tokens | **5.3** | Diagnose and optimize cost | prefix |
| 6.2 | Engineer prompts | **6.2** | Revise prompts | vendor-id |
| ~~6.3~~ | ~~Handle model outputs~~ | ~~6.3~~ | ~~Use structured output and defensive parsing~~ | ~~agree, mismatch, unreadable~~ (cut, see weakness 1) |

Pass the crosswalk as `SkillCopy.december = { "2.3": "2.1", "2.4": "2.4", "5.4": "5.3", "6.2": "6.2" }`. Without it, `skillKit` drops the lesson links on a dated track (`lessonCode` returns undefined when `dated && !copy.december`). No desk passes one yet, so this one would be the first.

Retarget `conceptNotes.returned.objective` from `"2.4"` to `"2.3"`. Joining results on `custom_id` is taught in the December 2.1 lesson ("Results can arrive in any order, so always key them by `custom_id`", `lib/claude/lessons/developer-foundations.ts` L391 area). It isn't in 2.4, which covers streaming events, error classes and the Files API.

These objectives carry real weight. In the December CCDV-F guide, domain 2 is 20% and domain 5 is 12% (`lib/claude/december-blueprints.ts` L27–40). The Dec-7 CCDV-F samples hinge on exactly this kind of precise API semantics (`research/exam-realism.md` §2: event order, stop reasons, cache-breakpoint prefix matching).

### Overlap with supplier-ledger, stated

`supplier-ledger` (CCDV-F's first mission and a prerequisite of this one) already teaches:
- the ledger kinds this pack had (agree, mismatch, unreadable: the same invoices 303 and 318), and
- a `cutoff` concept on a **live** call (`lib/missions/packs/supplier-ledger.ts` L34, L88–91, L197–200): `max_tokens: 120`, the reply stops mid-line, parsing fails, "never parse a cut-off reply", with an exam item on the same mechanism (`supplier-ledger-q-max-tokens`, L341–350).

So this pack keeps **only what is new for batches**: a batch result whose `result.type` is `succeeded` can still be a cut-off answer, and an importer that branches on `result.type` alone files it. That is the point of the cutoff kind, its rule, its stage 2 page and its exam item (§7, item 8, which is built around an importer that checks `result.type` only). The night `short` defect (a crate with `max_tokens: 64`, caught at the bench) is **dropped**: it would have been a third pass over "max_tokens is a ceiling", after supplier-ledger and the morning kind. The `max_tokens` fix is mentioned once, as the fix, never as a separate lesson.

### What a learner gets that a practice question can't give
- **The positional-join trap, about to happen.** The importer still runs last night's rule: the third answer back goes on the third row. Dev says so before every morning item ("The importer is about to file it on row A-103"), the label in the box says `order-A-101`, and the two rows are labelled side by side on the shelf. Let it stand and the slot turns red WRONG ROW, with one stall's tomatoes on another stall's row.
- **Live versus batch as a person waiting, or not.** A vendor stands at the counter under a pulsing red lamp when their reply rode the truck. A second vendor at the same counter says "No rush, I'll read it in the morning", and that one belongs on the truck. The question is who is waiting, not where they stand.
- **"Succeeded" is not "finished".** A result that says `succeeded` comes back with half a JSON record. The importer would file it.
- **Transient versus deterministic retry.** An expired crate rides again and lands. An oversized photo sent again is refused again. A row left empty because "it failed" stays empty.
- **Stage 2's manifest, then the 60-record night.** One wrong line, such as positional filing, passes plenty of the normal night and wrecks the big one.

### What is weak today (each with the fix in this brief)
1. **A third of the mission repeats the mission before it** (see the overlap above). **Fix: cut agree, mismatch and unreadable**, drop objective 6.3, remove the manifest's "Lina's ledger" section and the ledger lectern. Add one batch-native kind, **cutoff**, built around `succeeded` not meaning complete.
2. **One generic question and the full vocabulary on every item.** Every night item gets four moves and every morning item five, under "What does the dock do with it…?" (`freight-desk.tsx` L92–96; logic L20–22). **Fix:** three question families with three direct answers each (§4).
3. **Stage 1 reads off the card.** Six to nine fields plus papers and a quote. **Fix:** one large piece of evidence and at most two facts (§4). The rows an answer would act on are shown in the room, not in the box.
4. **The stream defect teaches a wrong mechanism.** "The truck bounced at the dock: batch requests can't stream, so the whole batch was refused" (pack L331). The docs say batch `params` are validated asynchronously and errors come back when the batch ends (§2 row 5). **Fix:** cut the stream defect from stage 1 and from the stage 2 check page. It stays as one plain line in "Dock rules" (More details) and in two exam items, with the right mechanism.
5. **Outdated facts.** The 5 MB image limit is 10 MB on the Claude API, and `overloaded_error` is used as a batch result error (§2). "The depot", "cache mark" and "the dock's check" are never defined (mission-map survey). **Fix:** plain definitions at first contact (§4, "Words the learner meets").
6. **The cache meter and the spend line don't match the claims.** The sound manifest shows CACHE READ 100%, but batch cache hits are best effort (30–98%). The old import shows 91%. `freightScene` counts every archive crate as a hit (logic L253) and packing never changes spend (`routeCents` has no cache term, pack L744).
7. **The old import never shows the signature failure.** `oldManifest` resubmits everything, so returns go `truck` and never `next`: in stage 3 the old import has 0 rows on the wrong row (first-draft run: misfiled 0, duplicates 16). **Fix:** the old import files returns positionally and resends every failure (§5, §6).
8. **The exam items are short, and the key is almost always the longest option** (9 of 10; §7).
9. **People don't act.** Dev and Inez loop at the market's stall desks (§3).
10. **No layout A.** No `talkLayout()` branch, no hints, no result screen, stage 2 is a nine-part form on one scroll.

The premise is sound and on-blueprint: realtime versus batch, `custom_id` join, prefix caching, retry policy and examples at the boundary are all core CCDV-F December 2.1, 2.4, 5.3 and 6.2 content.

---

## 2. Fact check

Checked against the official docs on 2026-11-29 (re-checked for revision 2). Line numbers are in `lib/missions/packs/night-freight.ts` unless another file is named.

| # | Claim (where) | Verdict | Source | Corrected wording / note |
|---|---|---|---|---|
| 1 | Message Batches about half price (route hint L62, conceptNotes.archive L78, logic L59, room sign) | Correct | https://platform.claude.com/docs/en/build-with-claude/batch-processing ("reducing costs by 50 percent") | Keep "half price". |
| 2 | Results come back in any order, each with its custom_id (L93, L694, q-join) | Correct | batch-processing; https://platform.claude.com/docs/en/api/messages/batches/create (custom_id: "results may be given out of request order") | Keep. |
| 3 | custom_id: letters, digits, - and _, 1 to 64 characters (L83, L654, logic L63) | Correct | batches/create (`pattern: ^[a-zA-Z0-9_-]{1,64}$`; "Must be unique for each request within the Message Batch"); batch-processing | Keep. Underscore is legal (used in exam item 2). |
| 4 | "One bad label and the whole batch is refused" (L83); "The truck bounced at the dock… the whole batch was refused" (L330) | **Unverified** | batches/create and batch-processing document the pattern, not what happens when a custom_id breaks it. The only documented validation timing is for `params` ("validates the `params` object of each message request asynchronously"); custom_id sits outside `params`. | Never say "the whole batch" or "stopped the truck". Everywhere (stage 1 consequence, stage 2 line, hint, miss note, concept note) say **"the truck wouldn't take it"**: "The truck wouldn't take it: `order/A-104` isn't a label it accepts. It missed tonight's run." The sim keeps the outcome per crate (it already is). If someone confirms the real behaviour against the API once, the wording can be sharpened. |
| 5 | "Batch requests can't stream… so the whole batch was refused" (L83, L331, L303, L624, q-batch-body rationale) | **Wrong (mechanism)** | batch-processing: "A small number of Messages API parameters are not supported in batch requests. Including any of these returns a validation error" (`stream: true`, `speed`, `fallbacks`, `max_tokens: 0`) and "The API validates the `params` object of each message request asynchronously, and returns validation errors when processing of the entire batch has ended" | That stream isn't supported is correct. The outcome is a per-request error when the batch ends, not a refused truck. Cut the `stream` defect (`freightFor` L255, `crateOf` L239). Note: `stream: true` is a **valid** Messages API parameter (batches/create documents `stream` in `params` with its normal meaning), so "test the shape on the Messages API first" would not catch it (exam item 9). |
| 6 | max_tokens is a ceiling; a cut-off reply has stop_reason "max_tokens" | Correct | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons; https://platform.claude.com/docs/en/build-with-claude/structured-outputs ("Token limit reached… The output might be incomplete and not match your schema… Retry with a higher `max_tokens` value") | Used only by the morning cutoff kind now. The structured-outputs line also makes exam item 8's option c a fair distractor. |
| 7 | Cache reuses an exact front; handbook first, breakpoint at its end, stall and scan after (L88, q-prefix, logic packing L68–72) | Correct | https://platform.claude.com/docs/en/build-with-claude/prompt-caching ("Prompt caching covers the full prefix: `tools`, `system`, and `messages` (in that order), up to and including the block designated with `cache_control`") | Keep. |
| 8 | Stall first → "cache_read_input_tokens 0, full price for the 9,000-token handbook" (L332) | **Misleading** | prompt-caching: writes cost 1.25× base (5-minute) | "It rode with the stall sheet in front. No two crates started the same, so every crate paid to store the handbook and none reused it (cache_read_input_tokens 0)." |
| 9 | Breakpoint after the scan: "the whole crate is marked for the cache" (logic L72) | Correct as a wrong option | prompt-caching | Keep as a distractor. |
| 10 | "No cache mark" means no caching (logic L71) | Correct, with a caveat | prompt-caching (top-level automatic caching exists) | Cut the option (§5). |
| 11 | Sound packing shows CACHE READ 100% (scene `cache`, room meter, stage 3 table) | **Misleading** | batch-processing: "cache hits are provided on a best-effort basis. Users typically experience cache hit rates ranging from 30 percent to 98 percent"; tip: "Because batches can take longer than 5 minutes to process, consider using the 1-hour cache duration" | Count crates *packed to share the handbook*, not reads. Board: "HANDBOOK SHARED · 48 of 48 crates". The packing result and rule say reuse in a batch is best effort, and that a 1-hour cache mark helps a long night. |
| 12 | 9,000-token handbook caches at all | Correct | prompt-caching (minimums by model) | Keep. |
| 13 | Cache read price | Correct, stated fully | prompt-caching: reads "0.025x" on Fable 5.2, Mythos 5.2, Fable 5.1 and Mythos 5.1; "0.05x" on "Claude Opus 5.5 and Claude Sonnet 5.5"; "All other models use the standard 0.1x multiplier". Writes "1.25 times" (5-minute) and "2 times" (1-hour) | In learner copy say "a small fraction of the price (a tenth or less)". Never quote one multiplier as universal. q-cache-cost is replaced (§7). |
| 14 | `overloaded_error` as a batch result (L103, L223, L630, q-resubmit, logic L79) | **Unverified** | batch-processing: `errored` "Possible errors include invalid requests and internal server errors"; the sample code branches `invalid_request_error` ("Request body must be fixed before re-sending") against everything else ("Request can be retried directly") | Use `api_error` (a server error on Anthropic's side) for the retry kind. `overloaded_error` (529, "temporarily overloaded") is real on live calls (https://platform.claude.com/docs/en/api/errors). |
| 15 | Errored/expired: "the work never happened" (L103) | **Partly correct** | batch-processing: `errored`: "a message was not created… You aren't billed"; `expired`: "before this request could be sent to the model… You aren't billed". errors: 500 `api_error`: "Retry only if the response's `x-should-retry` header isn't `false`" | "Never ran" holds only for expired. For a server error say "no answer was made and nothing was charged". Say the same request "can usually go again", not "can always go again". |
| 16 | Image limit 5 MB (L108, L154–155, L320, L334, L646, q-resubmit) | **Outdated** | https://platform.claude.com/docs/en/build-with-claude/vision ("10 MB (base64-encoded) on the Claude API… 5 MB (base64-encoded) on Amazon Bedrock") | Photos become 14.2 MB and 16.8 MB (over the limit even before base64). Wording: "over the 10 MB per-image limit". Drop the quoted error string. |
| 17 | Resubmit only retryable failures under the same custom_id; fix invalid ones first (L103, L108, q-resubmit) | Correct | batch-processing sample code (row 14); errors (400 `invalid_request_error`: "an issue with the format or content of your request") | Keep. custom_id only has to be unique within one batch, so reusing the label in tonight's batch is fine. |
| 18 | Paired examples for blank versus smudged (L113, q-paired-examples) | Correct (consistent) | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices; https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/multishot-prompting | "Decision boundary" is our framing, not a doc term. Keep it out of the UI. |
| 19 | Counter: a live request for latency-bound work; a batch returns later (L73, q-two-queues) | Correct | batch-processing: "most batches finishing in less than 1 hour"; "You can access batch results when all messages have completed or after 24 hours, whichever comes first"; "Batches expire if processing does not complete within 24 hours" | Never "never within seconds" (no minimum is documented). Say: "Most batches finish within an hour, some take up to a day. Nobody can stand at a counter that long." |
| 20 | q-two-queues: polling faster can't make a batch answer in six seconds | Correct | batch-processing (asynchronous processing; timing above) | Keep. |
| 21 | q-join: "the same key makes a re-import update the row instead of adding one" | Correct as design advice | Docs silent (application upsert) | Phrase as the importer's design. |
| 22–24 | Structured outputs / `total_cents` union type / posting rule (ledger kinds) | Correct | structured-outputs | Leave with the cut ledger kinds. |
| 25 | "The depot" (L103, L341, L366, L372; logic L64) | Jargon, undefined | n/a | "the batch service" or "Anthropic's side". Logic L64's detail becomes "Let the batch sort it out" (a tempting wrong option). |
| 26 | Room signs "NIGHT TRUCK · BATCHES", "COUNTER · LIVE · 6 S" (`freight-room.ts` L148, L162) | Correct | n/a | Keep. Change the cache board's label (row 11). |
| 27 | A batch result can be `succeeded` with `stop_reason: "max_tokens"` (cutoff kind) | **Inferred from the docs** (no page states the combination) | batch-processing: `succeeded`: "Request was successful. Includes the message result"; handling-stop-reasons: `max_tokens` means the response reached your max_tokens limit | Follows from the two definitions: `succeeded` means a message was made, and any message can stop at max_tokens. Safe to teach; label it inferred here. |
| 28 | A 1-hour TTL raises batch cache reads (copy, exam item 6) | Correct | batch-processing tip (row 11); prompt-caching ("By default, the cache has a 5-minute lifetime. The cache is refreshed for no additional cost each time the cached content is used"; 1-hour writes 2× base) | The cause the 1-hour TTL fixes is an entry expiring between uses more than 5 minutes apart. It does **not** fix concurrent requests: "a cache entry only becomes available after the first response starts" (prompt-caching). Exam item 6's stem now describes the expiry case. |
| 29 | Tokens, plainly | Correct | https://platform.claude.com/docs/en/about-claude/glossary ("Tokens are the smallest individual units of a language model, and can correspond to words, subwords, characters, or even bytes") | Learner wording: "counted in tokens (small pieces of words)". Side note, outside this mission: `lib/glossary/claude.ts` L18 says "roughly three-quarters of an English word each". The docs give "approximately 3.5 English characters" per token on earlier models, and say Claude 4.7 and later use a tokenizer producing "approximately 30 percent more tokens for the same text". Unverified as worded; worth softening to "a few characters each". |
| 30 | `output_config.effort` is a length cap (exam item 8, option d, as a distractor) | Correctly a distractor | https://platform.claude.com/docs/en/build-with-claude/effort ("Effort is a behavioral signal, not a strict token budget"; max_tokens "is a hard limit on total output") | Keep as a distractor. |
| 31 | Lesson code, `lib/claude/lessons/developer-foundations.ts` L384–386: every non-succeeded result goes to `requeue(item.custom_id, item.result.type)` | **Contradicts the docs' sample and this mission** | batch-processing sample code (row 14) | It re-queues `invalid_request_error` results unchanged, and files `succeeded` results without reading stop_reason. Fix in the lesson (not part of this conversion): branch on `item.result.error.error.type == "invalid_request_error"` (fix first) versus the rest (retry), and check `stop_reason` before `store`. |

---

## 3. What the room shows and must keep

**Way of answering.** The survey files this mission under "one vocabulary of 5–7 moves" (way 2). Converted, it becomes **a few worded answers per item whose places are in the room**. Every answer acts at a real object: the counter window, the night truck, the packing bench (the handbook binder sits on it), a shelf slot, the resend pallet, the held-for-staff bin. So stage 1 uses `RoomChoices` (`components/missions/room-answers.tsx`): the answers are in the box, and the room labels where each would act. The decisive pair is **two shelf slots labelled side by side**: the row the importer is about to use and the row the label names. Room labels carry the row only ("A · Row A-103", "B · Row A-101"), never "its label" or "next empty", so the room doesn't give the key.

**What the room carries of the lesson (keep all of it):**
- Night then morning. The clock line says so, and the truck's crates stack at night while returns slide in along the conveyor in the order they came back ("RETURNS · ANY ORDER").
- The slot words FILED / WRONG ROW / TWICE / WRONG STATUS on the archive shelves, plus the twin crate for a duplicate. Add HALF ANSWER (the cutoff's slot state).
- The counter lamp pulsing red with a vendor still standing there.
- The refused square, the resend pallet ("BACK ON TONIGHT'S TRUCK") and the held bin.
- The cache board, renamed "HANDBOOK SHARED". It reads 0 of N when crates go stall-first.

**Remove.** The ledger lectern and `FreightScene.ledger`. The returns-tone `invoice` band.

**Add to the room (`freight-room.ts`):**
1. `export const freightPoint = (spot: Spot, height?: number): readonly [number, number, number]` from the existing `spots` table, and `export const slotPoint = (index: number): readonly [number, number, number]` → `[slotX[index % 4], slotY[Math.floor(index / 4)] + .25, shelfZ + .3]` (index *i* in `FreightScene.shelf`, the order `drawSlots` uses). With 48 one-row crates the big night needs 48 slots; the hand-built day needs at most ~8. Show the shelf as a window onto the rows in play (the current item's two rows plus recent ones) rather than 48 slots at once.
2. Return `focus` and `zoom` (the `MissionRoom` type in `mission-rooms.ts` L10–24). `focus()` returns the mover's target while it flies; otherwise `spots[state.look]` when the desk sets `FreightScene.look?: Spot` (stage 2's `onView`); otherwise the truck at night and the shelves in the morning. `zoom: 1.6`.
3. `FreightScene.asking: "counter" | "crate" | "return" | null` (the current item), so a vendor stands at the counter window while a counter item is in hand, for both the waiting vendor and the "no rush" one.
4. `FreightScene.shared: { packed: number; of: number }` in place of `cache: number | null` (§2 row 11).

**The people's actions.** Take the two residents over with `drivesResidents: residents.length > 0`, following `catalog-room.ts` (`Routine` from `lib/scene/routine.ts`, beats keyed to `move.id`):
- **Dev (residents[1]).** Night: at the packing bench working. When a move goes to `truck`, he picks up (PickUp_Table), walks to the truck and sets the crate down (Interact). When it goes to the bench, he works at the binder for about 3 s. Morning: he waits at the conveyor's end, then carries the return to the slot the answer chose (even a wrong one), to the pallet, the held bin or the bench.
- **Inez (residents[0]).** Night: at the counter window. When `asking === "counter"` she faces the vendor (Idle_Talking_Loop). On a live answer the waiting vendor walks off; on the truck the "no rush" vendor waves and leaves. On a wrong one the waiting vendor stays under the red lamp. Morning: at the held bin when something is held (she phones the stall: a talk beat), and at the bench beside Dev for an example.
- Keep the anonymous waiters for vendors left without a reply.
- Routes keep to the front aisle (z ≈ 3.3) and behind the market desks (z ≈ −2.4), never through the stall desk at (1.1, −1.2). Check at 1440×900 that no label collides with the box.

---

## 4. Stage 1 design (`floorStory`-style `HandStory<Freight>` in the desk)

### Shape of the day
- Unlock order (pack `content.unlockOrder`): `[["counter", "archive", "returned"], ["retry", "invalid", "label"], ["prefix", "vendor-id", "cutoff"]]`. Retry and invalid arrive together on purpose, since contrast is the lesson. Day sizes stay at 5, then 6.
- Ticket order: `tickets()` emits night items first, then morning items in arrival order (`TalkHand` walks entries in index order; the old `Dock` sorted them itself, desk L130–131).
- **Morning arrival is a derangement.** Every morning item comes back out of its own place, so the importer's positional target is never its own row. The big night's `(index * 7 + 3) % crates` already has no fixed point for 8 and 48 crates (6i ≡ −3 has no solution mod 8 or mod 48); `tickets()` (L527, `(returnIndex + 1) % morning`) must be checked or changed to the same rule. Assert it in `check-freight.cjs`.
- Replace `nextOpen` with **`target`**: the row the importer's positional rule picks, `rows[arrival − 1]` in the day's shelf order. `next` files there.
- Phase beat: the first morning item's speaker line starts "The truck's back. " The readings line leads with `{ label: "", value: phase === "night" ? "Night · loading the truck" : "Morning · answers coming back" }`.
- `intro`: "At night you decide how each piece of work reaches Claude. In the morning, where each answer goes." (19 words)
- `nextLabel`: "Next on the dock". `watch`: "Watch the dock: the crate goes where your answer sent it."
- `inRoom: true`, `custom` renders `RoomChoices` (night-watch pattern, desk L261–262).
- Flag: at night "Comes in here" at `nightStart` (3.3, 1.2, 2.95). In the morning, at `morningStart` (0.4, 1.05, −3.15).

Kinds after the cut: counter, archive (with a "no rush at the counter" variant), label (defect `slash` only), prefix, returned, vendor-id, cutoff, retry, invalid. Three question families. Kinds within a family share the question and the answer labels, so the wording never gives them apart. **Hints are keyed by what the item looks like, not its kind**, so the "no rush" archive item gets the counter hints.

### Words the learner meets, and where each is first explained

| Word | First seen | Plain definition, at that moment |
|---|---|---|
| live / the night truck | briefing line 2 | "live, for someone waiting (a Messages request), or on the night truck (the Message Batches API): half price, back within a day" |
| label (custom_id) | first crate's headline | small type under the stencil: "label (custom_id): the name the answer comes back with" |
| handbook | first crate, "Packed" fact; More details | "What's in a crate: the market's handbook (Claude's instructions and examples), then one stall's scan." |
| why Claude stopped (stop_reason) | first morning item, fact | value glossed: "end_turn · it finished" / "max_tokens · it ran out of room" |
| cache, cache mark (prompt caching, cache_control) | `copy.unlock.prefix` (group 3), before the first prefix crate | see the unlock line below |
| tokens, max_tokens | `copy.unlock.cutoff` (group 3) | see the unlock line below |
| server error, expired, invalid request | first Family E headline | headline values carry plain glosses (below) |

Wrap the bracketed real terms with the glossary `Term`/`Glossed` peek (`components/glossary/peek.tsx`); `lib/glossary/claude.ts` already has `custom-id`, `batches`, `stop-reason`, `end-turn`, `max-tokens`, `token`, `prompt-caching`, `cache-control`.

### Family N: tonight's work (counter, archive incl. "no rush", label, prefix)

**Speakers and lines** (`sayOf`):
- counter and "no rush": **Inez Vega** · Market manager. "`{vendor}` is at the counter. Claude is about to write the confirmation of today's order." (15 words). The same line for both, so the line doesn't decide it.
- archive, label, prefix crates: **Dev Shah** · Integration engineer. "This crate goes on the night truck at ten. Overnight, Claude reads `{stall}`'s scan and writes row `{order}`." (19 words)
- A follow-up after a fix (`item.after`): Dev: "Fixed at the bench: `{after}`. It's back on the dock for tonight's truck." (13 words)

**Evidence** (`evidenceOf`):
- counter-looking items. Box label "At the counter". Headline: the vendor's words. Waiting: "“Can you confirm today's order? I'm about to leave.”" No rush: "“No rush. I'll read it in the morning.”" One fact for both: `["Counter screen", "gives up after 6 seconds"]` (a property of the counter, true for both, so it doesn't decide). More details: "Service clock" ("A reply at the counter has to arrive while the person is still there.").
- crates. Box label "Crate for tonight's truck". Headline: the label as a stencil, `order-A-104` (or `order/A-104`), with "label (custom_id): the name the answer comes back with" in small type. Facts: `["Packed", "Handbook first, then the stall's scan"]` or `"The stall's sheet first, then the handbook"`, and `["Needed by", "the morning import"]`. More details: the scan line, "What's in a crate" (above), and "Dock rules" in plain words ("A label is letters, digits, - and _ only, 1 to 64 long. Crates can't ask for a streamed answer; the truck brings back whole answers. Every crate starts with the same handbook so Claude can reuse its copy.").

**Question** (all four): **"What happens to this before the truck leaves at ten?"** (11 words)

**Answers** (labels fixed; each maps to one route by kind):

| Answer | Detail | Route | Place in the room | Right for |
|---|---|---|---|---|
| Send it live, right now | Answered in seconds, at full price | `counter` | Counter window | counter |
| Load it on tonight's truck | Half price, back by morning | `truck` | Night truck | archive, "no rush", any follow-up |
| Fix it at the packing bench | Then it rides tonight | `repack` | Packing bench | label, prefix |

10, 10 and 10 words with details. Rotate the order by `pick % 3` like night-watch's `variant`.

**Hints** (first where to look, then the rule; never the answer):
- counter-looking (both variants): "Who is waiting for this answer, and for how long?" → "Most batches finish within an hour, some take up to a day. Nobody stands at a counter that long."
- crates share the first: "Read the label and how the crate is packed. Is anything off?" Second:
  - archive: "Nobody reads the archive before morning."
  - label: "A label may use letters, digits, dashes and underscores only."
  - prefix: "Claude can only reuse a front that's the same on every crate."

**Rule said after a right move** (`rightRule`):
- counter: "Someone's waiting, so it goes live. A batch answers when it's done, not while they stand there."
- archive: "Nobody's waiting, so it rides the batch at half price, under its label (custom_id)."
- "no rush" (archive kind, counter look): "Nobody's waiting, even at the counter. It rides the truck at half price."
- label: "A label (custom_id) is letters, digits, - and _ only, 1 to 64 long."
- prefix: "Claude reuses only an identical front. Handbook first, the cache mark after it, the stall's scan last."

**Consequences to reword** (`consequence`, pack L297–377; results use the answers' words):
- right `counter`: "`{name}` had the confirmation in seconds, answered live." Use "confirmation" everywhere, not "acknowledgment".
- right `truck` (archive): "On tonight's truck as `{label}` (its custom_id). It rides at half price and comes back under that label."
- right `truck` ("no rush"): "`{name}` waved and left. The confirmation rode tonight's truck at half price, ready by morning."
- wrong `counter` ("no rush"): "Answered live at full price, for someone who'd said no rush."
- right `repack`, prefix: "Fixed at the bench: handbook first, the cache mark after it, `{stall}`'s scan last. Every crate now starts the same."
- right `repack`, slash: "Fixed at the bench: relabelled `order-A-104`, letters, digits and dashes only. The truck will take it."
- wrong `truck`, slash: "The truck wouldn't take it: `order/A-104` isn't a label it accepts. It missed tonight's run." (§2 row 4.)
- wrong `truck`, prefix: §2 row 8.
- wrong `counter` at night (L319): keep, minus "and the crate's problem went with it" when the crate is clean.
- Delete every `stream` and `short` branch. Delete "the depot".

### Family S: an answer came back (returned, vendor-id, cutoff)

All three say `succeeded`, and all three come back out of their own place, so the importer's positional rule always points at the wrong row. The learner checks two things: is the row right (label against the importer's pick), and is the answer fit to file (the scan against Claude's answer, and why Claude stopped).

**Speaker and line:** Dev. "`{stall}`'s answer came back `{ordinal}`. The importer is about to file it on row `{target}`, the `{ordinal}` row." (18 words; "The truck's back. " in front on the first morning item). A follow-up: "`{stall}`'s answer is back again, `{after}`. The importer is about to file it on row `{target}`."

**Evidence:**
- Box label "Claude's answer". Headline, two parts in large type: "Scan: V-17 · Claude: V-17 (found)"; "Scan: V-▒4 · Claude: no ID (missing)"; "Scan: (empty box) · Claude: no ID (missing)"; or for cutoff "Scan: V-17 · Claude: {"vendor_id": "V-17", "goods": "3 crates tom…".
- Facts: `["Label (custom_id)", "order-A-101"]`, `["Why Claude stopped (stop_reason)", "end_turn · it finished"]` or `"max_tokens · it ran out of room"`.
- More details: Result "succeeded", the goods and amount, "Reading the scans" (Inez's paper: "▒ marks ink nobody can read: the vendor wrote an ID. An empty box means they didn't. Staff check the stall register for the first and phone the stall about the second."), and "The importer's rule" ("Last night's rule, still running: the first answer back goes on the first row, the second on the second.").

**Question:** **"Where does this answer go?"** (5 words)

**Answers:**

| Answer | Detail | Route by kind | Place |
|---|---|---|---|
| Let it go on row `{target}` | As the importer planned | `next` (wrong for all three) | `slotPoint(index of target)` |
| File it on row `{own}` instead | Moved before it's written | `post` (returned right; vendor-id and cutoff wrong) | `slotPoint(index of own)` |
| Not yet: fix the request | It goes again on tonight's truck | `example` for returned and vendor-id; `repack` for cutoff | Packing bench (the binder) |

10, 10 and 11 words. Neither filing answer says which rule it follows: the learner has to read the label fact against the two rows. The third answer covers both fixes in the same words ("fix the request"): a new example in the handbook is part of the request, and so is more room for the answer. Rotate the order.

> **Rejected critique (in part): "the importer's default is wrong on every item".** With the recast, answer 1 is the importer's default and is never right in stage 1, by design: that rule is the bug, and stage 2's "Filing" page is where the learner replaces it. Making it sometimes right needs an item that came back in its own place, where answers 1 and 2 would name the same row (shown twice in the room, and both "right"). Its temptation is inattention, which is the real failure in code too. The genuinely tempting wrong answer for vendor-id and cutoff is answer 2, "file it by its label", the rule the learner has just learned. That keeps the family a real decision after day 1.

This answer set needs both slots on the shelf. `story.scene` only gets `done` and `current`, so derive the rows in play in the desk from `done ∪ current` (each item's `orders` and `target`).

**Hints:**
- shared first: "Check two things: the label against row `{target}`, and the scan against Claude's answer."
- returned: "Answers come back in any order. Which row does its label name?"
- vendor-id: "▒ means ink nobody can read: the vendor wrote an ID. An empty box means they didn't."
- cutoff: "'Succeeded' only says an answer was made. Does this one look finished?"

**Rule after a right move:**
- returned: "Answers come back in any order. File each by its label (custom_id), never by its place in the pile."
- vendor-id: "A smudged ID and an empty box need different follow-ups. Claude needs an example of each."
- cutoff: "In a batch, 'succeeded' only means an answer was made. Check why Claude stopped (stop_reason) before filing."

**Consequences to reword:**
- right `post` (returned): "Filed on row `{own}` by its label, though it came back `{ordinal}`."
- wrong `next` (returned): "It came back `{ordinal}` and went on row `{target}`. Row `{target}` now holds `{stall}`'s answer." Slot WRONG ROW.
- wrong `next` (vendor-id, cutoff): "Filed on row `{target}`: the wrong row, and the answer wasn't fit to file either."
- right `example` (vendor-id): "Not filed yet. The request got a new example: a smudged ID, filed as unreadable, beside the empty box. Read again, `{stall}`'s ID came back unreadable."
- wrong `post` (vendor-id): "Filed as missing. Inez's staff phoned `{stall}` about an empty box, but the ID is there, just smudged."
- right `repack` (cutoff): "Not filed yet. The request got more room for the answer (max_tokens 1024); it rides again tonight under the same label." `follow`: a returned item `after: "a second night"`.
- wrong `post` (cutoff): "Filed half an answer: the record stops mid-word, and row `{own}` fails the morning check." `stake: true`, slot HALF ANSWER.
- wrong `example` (returned, L376): "The request changed for an answer that was already right. Row `{own}` stayed empty till tonight."

### Family E: no answer came back (retry, invalid)

**Speaker and line:** Dev. "`{stall}`'s crate came back without an answer. The truck leaves again at ten." (13 words)

**Evidence:**
- Box label "What came back". Headline: **"errored · server error (api_error)"**, **"expired · the batch ran out of time before it reached Claude"** or **"errored · invalid request (invalid_request_error)"**.
- Facts: `["Label (custom_id)", "order-A-101"]`, `["Charged", "nothing: no answer was made"]`.
- More details: the scan with its photo size ("Photo attached: 14.2 MB" for the invalid one; the others show a normal size), "Image limit" ("Each photo can be up to 10 MB."), and "The importer's rule" (one plain line). The learner has to put the photo size next to the limit to see that this failure will repeat.

**Question:** **"What happens to this order tonight?"** (6 words)

**Answers:**

| Answer | Detail | Route by kind | Place |
|---|---|---|---|
| Send it again tonight, as it was | Same label, same request | `truck` (retry right; invalid wrong) | Resend pallet |
| Fix it before it goes again | Staff change the request first | `hold` for invalid (right); `repack` for retry (wrong) | Held-for-staff bin |
| Leave its row empty | It failed, so it's finished | `post` (wrong for both: the fail-silent mistake) | Its empty slot |

11, 10 and 9 words.

**Hints:**
- shared first: "Read what came back. Was the problem in our request, or on Anthropic's side?"
- retry: "If the very same request went again, could it end differently?"
- invalid: "Look at the photo's size under More details. Would it pass tomorrow night?"

**Rule after a right move:**
- retry: "A server error or an expired request made no answer and cost nothing. It can usually go again as it was, same label."
- invalid: "An invalid request fails the same way every time. Fix it before it goes again."

**Consequences to reword:**
- right `truck` (retry): "Back on tonight's truck as `{label}`, the same label. Nothing that already landed rides twice."
- right `hold` (invalid): "Set aside for staff: the photo is over the 10 MB limit. Once it's shrunk, it rides again."
- wrong `truck` (invalid): "Sent again as it was, and refused again: the photo is still over 10 MB."
- wrong `repack` (retry), L341: "The request was fine; the server had a problem. Set aside to fix, it missed tonight's truck."
- wrong `post` (retry): "Row `{own}` stays empty for good, and nobody knows why. The same request would likely have worked tonight."
- wrong `post` (invalid): "Row `{own}` stays empty, and nobody hears about the photo."

### Miss notes (`missNote`, ≤30 words, plain first)
- counter (Inez): "`{vendor}` was standing right there. The night truck (Message Batches) can take hours. Someone waiting needs a live request."
- archive (Dev): "Nobody reads these before morning. On the truck they cost half as much and come back under their labels."
- "no rush" (Inez): "They told us there was no rush. Standing at the counter doesn't make it urgent; waiting does."
- label (Dev): "The truck only takes labels of letters, digits, - and _. It wouldn't take this one."
- prefix (Dev): "Claude reuses only an identical front. With the stall first, every crate starts differently, so none can reuse the handbook."
- returned (Dev): "Answers come back in any order. The label (custom_id) says whose row it is; the order it arrived in says nothing."
- vendor-id (Inez): "My staff check the register for a smudged ID and phone about an empty box. Claude only had an empty-box example."
- cutoff (Dev): "It says succeeded, but Claude stopped at max_tokens. Half an answer isn't an answer: give it more room and send it again."
- retry (Dev): "A server error or an expired request made no answer. The same request can usually go again under its label."
- invalid (Dev): "The photo is over the 10 MB limit. Sending it again gets the same refusal; someone has to shrink it first."

### Briefing and "Your job" (pack `guide.hand`, `copy.first`)
- `copy.first`: "Last night's import filed answers on the wrong rows and paid for the handbook on every crate. Tonight you run the dock." (22 words)
- `guide.hand.goal`: "Get every answer onto its own row, once, without paying more than you need to."
- `guide.hand.steps`: "Hear what's about to happen." / "Read the one thing in the box; the rest is under More details." / "Answer the question. The room shows where each answer acts." / "Read what happened, then Continue."
- `guide.hand.talk` (each line under 40 words):
  1. Dev: "Every night the market's archive goes to Claude: each stall's scan becomes one row on the shelves. Last night rows landed on the wrong shelves." → "What do I do?"
  2. Dev: "At night, decide how each piece of work reaches Claude: live, for someone waiting (a Messages request), or on the night truck (the Message Batches API): half price, back within a day." → "And in the morning?"
  3. Inez: "In the morning the answers come back in any order, one crate, one answer, one row. You decide where each goes. There's a hint under every question." → "Open the loading dock"
- Unlock lines:
  - `copy.unlock.label`: "New tonight: some crates carry a label the truck might not take."
  - `copy.unlock.prefix`: "New tonight: how a crate is packed. Claude can keep a copy of a front it has just read and reuse it at a small fraction of the price (prompt caching). The cache mark (cache_control) says where the shared front ends." (42 words; it's an unlock card, read once)
  - `copy.unlock.cutoff`: "New this morning: answers that say succeeded but stopped early. Each request gives Claude a set amount of room for its answer, counted in tokens (small pieces of words): that's max_tokens." (32 words)
  - `copy.unlock["vendor-id"]` stays. Delete `copy.unlock.agree`.
- `closingClean`: "Every answer is on its own row, once. That's the dock working." `stakeLabel`: "Wrong rows".

**Word count, first work screen** (archive crate): speaker 4, line 19, box label 4, headline 3 + gloss 10, facts 12, "More details" 2, question 11, answers 30, skill line 7, "Hint" 1: about **103 words**. Family S about 92, Family E about 80, counter about 78. Every one is under 110.

---

## 5. Stage 2 design: "The manifest" (`TalkPlan`, Dev)

**First visit: see the old import fail first.** Stage 2 opens after one counted day, which covers only counter, archive and returned. Five of the seven pages set policy for kinds the learner has only met as a sample. To keep it experience-first, the first visit opens with Dev's line "Here's last night's import on a normal night. Watch where it goes wrong." and one button, "Run the old import", which runs `oldManifest` on the normal night (it contains every kind). The run result groups failures by setting as usual, and each group's "Change this line" opens its page. After that run, pages open normally. If `TalkPlan` can't open on a run, put "Run the old import first" as the first action of page 1. The sample box (below) stays as the fallback for anyone who skips.

> **Rejected critique (alternative not taken): gate stage 2 until all three unlock groups have been played.** Counted days are one per calendar day (`shiftAvailableToday`), so the gate would hold stage 2 for at least three days. The old-import run puts every kind in front of the learner, failing in the room, before any page asks for a policy, which is what the gate was for.

Start from the old import (`today` marks its option), never blank. Seven pages, one setting each; the room turns to each page's place (`onView` → `FreightScene.look`). Page header: name in plain words · real term · room name. Option lengths are balanced (label + detail, words in brackets); the right option is never the longest.

| # | id | Name · real term · room | Dev's line | Question | Options (id: label · detail) | Today | Sample (if unmet) | Hint |
|---|---|---|---|---|---|---|---|---|
| 1 | `transport` (`Fields`, two `Choices`: `counter`, `archive`) | Who goes live, who rides the truck · Messages API or Message Batches API · counter window and night truck | "Two kinds of work reach Claude every evening: people waiting at the counter, and work nobody reads till morning." | "How does each kind of work reach Claude?" | Rows "Someone waiting at the counter" and "Anything nobody's waiting on (archive rows, 'no rush' at the counter)", each: `live`: Live, right away · answered in seconds, full price (9) / `truck`: On tonight's truck · half price, back within a day (10) | truck / truck | none | "Think of the vendor about to leave. How long would they wait for the truck?" |
| 2 | `check` | Checking a label before it loads · custom_id rules · the packing bench | "Remember the crate labelled order/A-104? The truck wouldn't take it." | "What happens to a crate whose label breaks the rules?" | `repack`: Fix it at the bench, then load it · letters, digits, - and _ (13) / `load`: Load it as it is · the batch service sorts labels out (12) / `live`: Send it live instead · a live request needs no label (11) / `staff`: Set it aside for staff · fixed by hand tomorrow morning (11) | load | label | "What did the truck do with order/A-104?" |
| 3 | `packing` | How every crate is packed · prompt caching: a shared prefix, then cache_control · the handbook binder | "Every crate carries the 9,000-token handbook. If every crate starts the same, Claude can reuse its copy." | "What goes in front, and where does the cache mark go?" | `binder`: Handbook first, mark after it, scan last · every crate starts the same (13) / `stall`: Stall sheet first, then handbook and mark · each crate starts with its stall (14) / `after`: Handbook first, mark after the scan · the whole crate goes in the cache (14) / `stall1h`: Stall sheet first, mark kept an hour · each copy lives longer (13) | stall | prefix | "Which part is the same on every crate? Does it come first?" Second, after a failed run only: "A longer life can't help a copy no other crate matches." |
| 4 | `join` | Where answers are filed · match results by custom_id · the archive shelves | "Answers come back in any order. Each one carries the label its crate left with." | "Which row does an answer go on?" | `label`: The row its label names · matched by custom_id (9) / `arrival`: The next row in order · rows fill as answers come back (11) / `stall`: The stall's newest row · matched by the stall name Claude read (11) | arrival | none | "Remember the answer that came back third. Which row was it really for?" |
| 5 | `stop` (new) | Before an answer is filed · check stop_reason, not only result.type · the archive shelves | "'Succeeded' means Claude made an answer. It doesn't mean the answer finished." | "What does the dock check before it files an answer?" | `check`: Why Claude stopped · cut-off answers go back with more room (10) / `file`: Only that it says succeeded · every succeeded answer is filed (10) / `resend`: Why Claude stopped · cut-off answers go back as they were (11) | file | cutoff | "If a cut-off answer went again with the same room, how would it end?" |
| 6 | `resubmit` | Crates that came back without an answer · retry server errors and expired requests, fix invalid ones · the pallet | "Some crates come back with an error, or expired. Some can go again as they are; some never will." | "Which crates go back on tonight's truck?" | `retryable`: Server errors and expired ones · invalid ones wait for a fix (11) / `failures`: Every crate that failed, as it was · invalid ones go too (12) / `everything`: The whole night again · answers and all, just to be safe (11) / `none`: Nothing goes back tonight · a failed row stays empty for good (11) | failures | retry or invalid, whichever wasn't met | "Would the oversized photo pass if it went again unchanged?" |
| 7 | `examples` | The handbook's examples · few-shot examples · the handbook binder (Inez speaks this page) | Inez: "My staff check the stall register for a smudged ID and phone the stall about an empty box. Claude files both as missing." | "What goes into the handbook's examples?" | `pair`: A smudged ID and an empty box · smudged is unreadable, empty is missing (13) / `keep`: The one example it has · an empty box, filed as missing (11) / `same`: A smudged ID beside the empty box · both filed as missing, to be consistent (14) / `careful`: One line: "Be careful with vendor IDs" · no new examples (10) | keep | vendor-id | "Which two scans does Claude mix up? Do its examples tell them apart?" |

**Results that teach.** The `packing` result for `binder`: "Every crate starts the same, so Claude can reuse the handbook. In a batch that reuse is best effort; on a long night, a 1-hour cache mark (ttl) helps more crates find the copy." This is where the 1-hour mark is taught: in words, not as a bundled option.

> **Rejected critique (in part): a separate 1-hour toggle.** Moving the 1-hour mark out of `binder` is adopted (it now lives in the result text, the rule and exam item 6). A toggle of its own is not added: the sim has no model of when copies expire, so the toggle would have no consequence in the room. The `stall1h` distractor stays, because "a longer life fixes a front that never matches" is a real misconception (exam item 5, option c).

Changes to `lib/missions/night-freight.ts` `settings` / `manifestRules`:
- Cut `schema` and `rule`. Cut packing `nomark` (§2 row 10) and examples `staff` and `clean`. Add packing `stall1h` → prefix kind `truck`, examples `same` → `post`, the new `stop` setting, and narrow `check` to the label only (no `stream`, no max_tokens).
- `manifestRules`: `prefix: m.packing === "binder" ? "repack" : "truck"`. `cutoff: m.resubmit === "everything" ? "truck" : m.stop === "check" ? "repack" : m.stop === "resend" ? "truck" : "post"`. `vendor-id: m.examples === "pair" ? "example" : "post"`. `returned: m.resubmit === "everything" ? "truck" : m.join === "label" ? "post" : "next"`. "No rush" crates follow `transport.archive`.
- `soundManifest`: `{ counter: "live", archive: "truck", check: "repack", packing: "binder", join: "label", stop: "check", resubmit: "retryable", examples: "pair" }`.
- `oldManifest`: `{ counter: "truck", archive: "truck", check: "load", packing: "stall", join: "arrival", stop: "file", resubmit: "failures", examples: "keep" }`, with `replacedRoute` to match: returned → `next`, cutoff → `post`, vendor-id → `post`, retry and invalid → `truck`, the night kinds → `truck`. `check-freight.cjs` asserts that the two agree.
- **Packing applies to every crate.** When `manifest.packing !== "binder"`, `playNight` copies each clean night crate with `packing: "stall-first"` before `runDay` (the concept stays `archive`). In `consequence`, `archive` + `truck` with `packing === "stall-first"` stays `correct: true` but returns `cents: 1` (the handbook stored again, never reused; one request per crate now, so half the old surcharge), and its text adds "The handbook rode unshared." `freightScene` counts a crate as sharing only when it rode `binder-first`.

> **Rejected critique (in part): TWICE in stage 1.** No stage 1 item adds a whole-night resend. Family E is about one crate; a whole-night item would be a fourth family and a fourth question for one lesson. TWICE is met in stage 2, where "The whole night again" is a real option, its run shows the twin crates, and the blame line names it. q-resubmit's option c tests it on the exam side.

**Blame mapping** (`groupIssues`, setting at fault → the learner's words):

| Kind (and route) | Setting | `because` |
|---|---|---|
| counter | transport | "`{vendor}` was waiting. The truck can take hours." |
| archive, "no rush" | transport | "Nobody was waiting. Live, it cost twice as much." |
| label | check | "The truck wouldn't take a label with a slash." |
| prefix (and every crate when packing isn't `binder`) | packing | "No two crates started the same, so none could reuse the handbook." |
| returned, route `next` | join | "Answers come back in any order. The label says whose row it is." |
| returned, route `truck` | resubmit | "A crate that already landed rode again, so its row came in twice." |
| cutoff | stop | "It said succeeded, but stopped at max_tokens. Half an answer got filed." |
| retry, invalid | resubmit | "A server error can usually go again; an oversized photo fails every time." |
| vendor-id | examples | "Claude still files a smudged ID as missing. It has never seen one labelled unreadable." |

**Example for unmet kinds.** Read `shifts.concepts` (as `pack-skills.ts` does). For any page whose kind has `correct + wrong === 0`, set `PlanSetting.sample` to that kind's Stage 1 box (`evidenceOf(freightFor(kind, n))`), headline and one fact only, with "Here's one you haven't met yet" above it.

**Run words** (`TalkPlan.words`): run "Run a normal night on the manifest", rerun "Run the night again", next "Go to the 60-record night", skip "Show the whole night", today "The old import", room "On the dock", change "Change the manifest". While running: "The dock is working on your manifest. Watch each crate go." Finished with failures: "A normal night: `{right}` of `{total}` went the right way. Each one that went wrong names the line to change." Clean: "Every crate and every answer went the right way. The 60-record night is the test."

**Check.** Every single change to the sound manifest must still fail the 60-record night, and most must fail at least one record of the normal night. Re-run `scripts/check-freight.cjs` after the changes.

**Word count per page:** name, term and room about 15, line 15–25, question 10, options 4 × 12 = 48, hint 1: about **95–105 words**, about 120 with a sample.

---

## 6. Stage 3 design: "The 60-record night" (`TalkDay`, Inez)

**Composition (one crate = one request = one row).** 12 people at the counter (11 waiting, 1 "no rush") and **48 crates**, each one label and one row (A-301 to A-348). `night()` stops pairing rows: `orders: [`A-${row}`]`, `row += 1`. With twice as many crates, halve the per-crate truck price (`routeCents.truck` 4 → 2) so the sound manifest's spend stays where it was, and re-tune `limits` (below).

Crates by night kind → morning kind (48):
- label (slash) → returned ×3; prefix → returned ×3
- archive → returned ×22, vendor-id ×6, cutoff ×4, retry ×5 (3 server errors, 2 expired), invalid ×3, "no rush" is the counter's 12th
- Interleave the counter people every 4–5 crates as the old list does; build the list with a small generator rather than by hand. The normal night (L578–591) becomes: counter, label→returned, prefix→returned, archive→retry, counter ("no rush"), archive→invalid, archive→vendor-id, archive→cutoff, archive→returned, archive→returned (2 at the counter, 8 crates).

**Before.** Inez: "Tonight: 12 people at the counter and 48 archive crates, one row each. The answers come back through the morning in any order. Nobody touches a crate." Plan summary rows: Who goes live · `{counter}`; Labels · `{check}`; Packing · `{packing}`; Filing · `{join}`; Before filing · `{stop}`; Failed crates · `{resubmit}`; Examples · `{examples}`.

**The guess** (`limitGuesses(limits, "Staff time", extra)`), prompt "Before the truck leaves: which will your manifest come closest to?", note "A guess, not a score. Picking one sends the truck." Options: "The counter" · "11 people who need a reply in seconds" (extra; `share = late / 11`); "Staff time" · "40 minutes of fixing rows"; "The budget" · "$1.80 for the night". Re-tune `limits.spendCents` and `staffMinutes` after the composition change so the sound manifest lands at 85–95% of the closest limit, the old import goes over, and the closest limit isn't the obvious one.

**Run line** (`dayLines`): "staff time `{m}` of 40 min · spend `{$}` of $1.80 · `{n}` wrong rows" (the last only when > 0). Latest line: "`{customer}`: `{event.text}`". Running words: "The dock is running on your manifest." Skip: "Skip to the morning's end".

**Headline against the old system:**
- When the old import misfiled rows and yours filed none: **"The old import filed `{old.misfiled}` answers on the wrong row and left `{old.late}` people waiting at the counter. Your manifest: none, and none."**
- Otherwise: **"Your manifest held the 60-record night."**
- Old line: "The old import on the same night: `{late}` left waiting, `{misfiled}` answers on the wrong row, `{half}` half answers filed, `{refused}` crates the truck wouldn't take, handbook shared on `{shared}` of 48 crates, `{minutes}` minutes of fixing and `{spend}`."
- Expected with the §5 old manifest (assert, don't hard-code): misfiled ≈ 28 (every returned crate, since arrival is a derangement), half answers 4, refused 3, shared 0 of 48.

**Ending copy:** `day.held`: "Every answer on its own row, once, and the handbook shared on every crate. The manifest stays as it is." `day.missed`: "We didn't make it. Each record that went wrong names the line of the manifest that sent it." `stakeGoal` as the kit derives it ("No answer on the wrong row, or on a row twice").

**Word count:** before about 95; ending about 100.

---

## 7. Exam bridge

### Audit of today's `proofQuestions` (pack L382–503)

| What | Value | Real CCDV-F Dec-7 samples |
|---|---|---|
| Count | 10 (2 shown a day; `proofPerDay` unset) | — |
| Stem words, median | **39.5** (range 32–54) | 62 |
| Option words, mean | **12.0** | 24.5 |
| Correct option strictly the longest | **9 of 10** | target: never systematically |
| Key positions | a 1, b 5, c 4, d 0 | balanced |

Item-by-item: q-two-queues correct (strawman d); q-batch-body blurs async params validation (§2 rows 4–5); q-join correct; q-resubmit uses `overloaded_error` and 5 MB (§2 rows 14, 16); q-prefix correct; q-cache-cost illustrative and ignores best-effort hits (replace); q-paired-examples correct; q-schema-not-truth, q-unreadable, q-posting-rule duplicate supplier-ledger (cut).

### Rewrite plan: nine items, `proofPerDay: 3`

Targets: stems of 55–85 words with evidence, four options of 15–21 words, distractors that are real mechanisms failing for one reason (`exam-realism.md` D1–D11), keys a 2, b 3, c 2, d 2, no "all of the above" key. The rationale is given for the key; each distractor's rationale names its failure in 15–30 words.

1. **night-freight-q-two-queues** (counter, 2.3; key **d**). "Jefferson Market's import handles two kinds of work each evening. Twelve stallholders stand at a counter screen waiting for Claude to confirm their order, and they leave if nothing appears within six seconds. Forty-eight archive scans are independent, and nobody reads the archive before morning. The team wants to cut the evening's API spend without slowing the counter. Which design meets both constraints?"
   - a. Submit all sixty requests as one Message Batch and poll it every second, showing each confirmation the moment it arrives. *(batches are asynchronous; most finish within an hour, and polling can't make one answer in six seconds)*
   - b. Send all sixty as live Messages requests with streaming on, so every confirmation starts rendering within a second. *(meets latency, misses the cost goal)*
   - c. Batch the twelve confirmations together at the end of the evening, and send each archive scan live while it is fresh. *(inverted)*
   - d. Send the twelve confirmations as live Messages requests, and submit the forty-eight archive scans as one Message Batch. *(key: choose the transport by who is waiting; batches are 50% off)*
2. **night-freight-q-batch-body** (label, 2.3; key **b**). "Before tonight's Message Batch goes out, Dev reviews three of its 48 requests. A-101 has `custom_id: \"order_A-101\"`, with an underscore. A-102 sets `stream: true`, copied from the live counter client. A-103 has `custom_id: \"order/A-103\"`. Apart from these, each request matches a call that already works on the Messages API. The batch must come back complete by morning. Which review comment is correct?"
   - a. Only A-103 needs changing: its slash breaks the custom_id pattern, and the Batches API ignores the stream flag. *(batches reject `stream: true` with a validation error)*
   - b. A-102 and A-103 need changing: batches reject streaming, and a slash breaks the custom_id pattern. *(key: `^[a-zA-Z0-9_-]{1,64}$` allows the underscore)*
   - c. All three need changing: custom_ids allow only letters, digits and hyphens, and batches reject streaming. *(the underscore is legal)*
   - d. None need changing: the Batches API accepts any custom_id up to 64 characters and drops the stream flag. *(D11: non-existent behaviour)*
3. **night-freight-q-join** (returned, 2.3; key **c**). "Dev's importer submits 48 archive requests with custom_ids `order-A-101` through `order-A-148`. It then reads the results file and writes result 1 to row A-101, result 2 to row A-102, and so on. This morning Inez found Dock Greens' tomatoes on Salt Works' row, and three rows holding another stall's vendor ID, although every result says `succeeded`. What should the importer change?"
   - a. Sort the results file by each result's completion time before writing, so rows fill in the order the work finished. *(the same unpredictable order)*
   - b. Submit the requests in smaller batches of ten, so their results are more likely to return in submission order. *(D4: frequency, not mechanism)*
   - c. Write each result to the row named by the custom_id it carries, whatever position it holds in the file. *(key)*
   - d. Match each result to a row by the stall name Claude extracted, falling back to file position when names repeat. *(names collide; falls back to the bug)*
4. **night-freight-q-resubmit** (retry, 2.4; key **a**). "This morning's batch results: 44 `succeeded`; A-101 `errored` with `api_error`; A-213 `expired`; and A-214 `errored` with `invalid_request_error`, because its attached photo is over the 10 MB per-image limit. Last month a script that resubmitted the whole batch imported 44 rows twice. Tonight's batch goes out at ten. Which requests should it carry, and how?"
   - a. A-101 and A-213 unchanged under their custom_ids; A-214 only after staff shrink its photo below the limit. *(key)*
   - b. A-101, A-213 and A-214, all unchanged under their original custom_ids, since none of the three produced a message. *(a deterministic failure retried)*
   - c. All 47, under fresh custom_ids, so the night's records refresh together and any stale rows are overwritten. *(duplicates)*
   - d. None; errored and expired requests are final once a batch ends, so the three rows are marked as failed. *(D9: fail-silent)*
5. **night-freight-q-prefix** (prefix, 5.4; key **b**). "Every archive request carries the same 9,000-token vendor handbook and two worked examples as system blocks, with `cache_control: {\"type\": \"ephemeral\"}` on the last block. The first system block begins `Stall: {{stall}} (order {{order_id}}).` Last night's batch cost about the same as the night before caching was added. Usage shows `cache_creation_input_tokens` near 9,000 on every request and `cache_read_input_tokens: 0`. What change restores cache reads?" (64 words)
   - a. Add a second cache_control breakpoint right after the stall line, so the handbook beneath it is cached on its own. *(the prefix is cumulative; the front still differs)*
   - b. Move the stall and order line below the breakpoint, into the user message, so every request's prefix is identical. *(key)*
   - c. Switch the breakpoint to the one-hour TTL, so the cached handbook survives the batch's long processing window. *(D4: a longer life for entries that never match)*
   - d. Trim the handbook under the model's minimum cacheable length, so requests stop paying for cache writes at all. *(drops caching altogether)*
6. **night-freight-q-ttl** (prefix, 5.4; key **d**; replaces q-cache-cost). "Dev's nightly batch sends 48 archive requests that now share an identical 9,000-token prefix, marked with `cache_control: {\"type\": \"ephemeral\"}` and no `ttl`. The batch runs for about 40 minutes. Usage shows cache reads on requests processed close together, but fresh cache writes on many requests processed more than five minutes after any other request that used the prefix. Which change most likely raises cache reads while keeping the batch discount?" (70 words)
   - a. Move the cache_control marker to the end of each user message, so the whole request is stored as one entry. *(varying content enters the prefix)*
   - b. Send the 48 requests as live Messages calls, one at a time, so each reads the entry the previous one wrote. *(loses the discount the stem keeps)*
   - c. Add a second identical breakpoint before the handbook, so each request has two chances to find a matching entry. *(the same entry, the same expiry)*
   - d. Set `ttl: \"1h\"` on the prefix's cache_control, so an entry written early is still live forty minutes later. *(key: the default lifetime is 5 minutes; the batch docs recommend the 1-hour duration)*
7. **night-freight-q-paired-examples** (vendor-id, 6.2; key **c**). "The archive extractor returns `vendor_id: null, status: \"missing\"` both for Hill Dairy's empty ID box and for Orchard Row's smudged `V-▒4`. Inez's staff handle the two differently: they check the stall register for a smudged ID and phone the stall about an empty box. The prompt holds one worked example: an empty box labelled missing. Which revision most directly fixes the confusion?"
   - a. Add a worked example of a smudged ID labelled missing beside the empty-box example, so Claude treats both consistently. *(the same boundary with the wrong label)*
   - b. Add an instruction asking Claude to read vendor ID boxes carefully and to say when it is unsure. *(D1/D2: an instruction in place of an example)*
   - c. Add a worked example of a smudged ID labelled unreadable, beside the existing empty-box example labelled missing. *(key)*
   - d. Tell Claude to infer a smudged digit from the stall name, and to return missing only when it cannot. *(invents data)*
8. **night-freight-q-cutoff** (cutoff, 2.3; key **b**; new, batch-specific, deliberately unlike `supplier-ledger-q-max-tokens`). "The archive importer checks one field in each batch result: when `result.type` is `succeeded`, it writes the message text to the row named by its custom_id; anything else goes back on tonight's batch. This morning three rows hold half a record and failed the nightly check. Their results show `type: \"succeeded\"`, `stop_reason: \"max_tokens\"` and `output_tokens: 64`. Each request set `max_tokens: 64`; a full record runs about 190 tokens. What should change?" (72 words)
   - a. Treat these three like errored results and resubmit them unchanged tonight, since no usable record came back. *(the same 64-token limit cuts them off again)*
   - b. Check stop_reason as well as result.type, and resend max_tokens results with a limit that fits the whole record. *(key: succeeded means a message was made, not that it finished)*
   - c. Add a JSON schema with structured outputs, so every succeeded result is guaranteed to be a complete, valid record. *(structured outputs: at max_tokens "the output might be incomplete and not match your schema")*
   - d. Lower output_config effort for these requests, so Claude writes a shorter record that fits inside 64 tokens. *(effort is "a behavioral signal, not a strict token budget")*
9. **night-freight-q-async-validation** (label, 2.3; key **a**; new). "To match the live counter client, Dev adds `stream: true` to the params of every request in tonight's Message Batch. The create call returns a batch ID without an error, and the job logs 'submitted' and stops. Nobody checks the batch again until the morning import runs, which files every result it finds. When the batch ends, what should Dev expect, and what should change?" (64 words)
   - a. Each request comes back errored with a validation error; drop stream and have the job check every result's type. *(key: params are validated asynchronously; `stream: true` isn't supported in batches)*
   - b. Every request succeeds, because the Batches API ignores stream and returns each complete message in the results file. *(D11)*
   - c. The results arrive as server-sent events, so the morning importer must be rewritten to assemble each message from its deltas. *(D5: a streaming mechanic misapplied)*
   - d. The batch stays in progress until its 24-hour limit, then every request expires and can be resubmitted unchanged. *(the wrong failure mode)*

Measured on the copy above: stems 54–72 words (q-resubmit at 54 sits one word under the floor; add "and rows A-101, A-213 and A-214 are still empty" if it needs lifting), options 15–21 words. The key is strictly the longest in **0 of 9** (item 9: key 19, option c 20; item 8: key 18, option c 19; item 2: key 15, options a and d 18). Keys: a 2 (4, 9), b 3 (2, 5, 8), c 2 (3, 7), d 2 (1, 6). No item has an "all" or "none" key. Set `proofPerDay: 3`.

---

## 8. Implementation notes

### Files to touch
- **`components/freight-desk.tsx`.** Add the `talkLayout()` branch (old panel behind `?work=panel`) with `data-dock="talk"`. Add `freightStory: HandStory<Freight>` with `sayOf`, `evidenceOf`, `questionOf`, `answersOf` (returning `RoomChoice & { key: Route }`, places from `freightPoint`/`slotPoint`), `hints` (keyed by look: counter-looking, crate, family S, family E), `rules`, `missNotes`, `practise` and `skillCopy` (with the `december` crosswalk). Add `TalkManifest` (`TalkPlan`, seven pages, the first-visit old-import run, `onView` → `look`, `groupIssues` with the §5 blame) and `TalkBigNight` (`TalkDay` with the guess and headline). Fold the rows in play from `done` + `current` (`orders` and `target`); set `asking` from the current item. `answersOf` maps the same label to different routes by kind (S's third: `example` or `repack`; E's second: `hold` or `repack`). Open the manifest tab as today (`counted > 0`).
- **`lib/missions/packs/night-freight.ts`.**
  - Concepts: remove `agree`, `mismatch`, `unreadable`; add `cutoff` (phase morning, `result: "succeeded"`, `stop: "end_turn" | "max_tokens"`, a partial `answer` string, `next`: a returned item `after: "a second night"`). Add a "no rush" variant to `archive` (`vendor` set, `later: true`; never the first archive item of day 1).
  - Remove the `stream` and `short` defects, the invoices, `lina`, `arturo`, `ledgerProcedure` and the ledger proof items.
  - Replace `nextOpen` with `target` (the positional row) and make every morning arrival a derangement.
  - `night()`: one order per crate; `routeCents.truck` 4 → 2; the new compositions (§6).
  - Facts: photos 14.2 MB and 16.8 MB, "over the 10 MB limit"; `overloaded_error` → `api_error`; label wording "the truck wouldn't take it" everywhere (concept note L83, L330).
  - `unlockOrder`, `tickets()` ordering, the consequence wording (§4), concept notes and `examTerm`s (retry: "Resubmit server errors and expired requests unchanged, under the same custom_id"; label: "custom_id pattern: letters, digits, - and _, 1–64"; cutoff: "In a batch, succeeded isn't complete: check stop_reason"), `returned.objective` → `"2.3"`, `objectives: ["2.3", "2.4", "5.4", "6.2"]`.
  - `copy` (unlock lines with the definitions in §4), `guide`, `day` (`brief`, `held`/`missed`), `proofQuestions` (§7), `proofPerDay: 3`.
  - `people.why`: counter, "no rush" and vendor-id → Inez, else Dev.
- **`lib/missions/night-freight.ts`.** `settings`, `manifestRules`, `soundManifest`, `oldManifest` (§5). Remove `ledger`. Replace `cache` with `shared`; `freightScene` takes the manifest's packing so every crate counts. Add `look`, `asking`, and the HALF ANSWER slot state. `actionsFor` and `verbs` stay for the panel only.
- **`lib/scene/freight-room.ts`.** Exports `freightPoint`, `slotPoint`; return `focus`, `zoom`, `drivesResidents`; accept `residents`. Remove the ledger lectern. "HANDBOOK SHARED · n of N". A vendor at the counter for `asking === "counter"`. Script Dev and Inez (§3). A shelf window for 48 rows.
- **`scripts/check-freight.cjs`.** Keep "every single change fails the big night" and "sound = soundRules, old = replacedRules". Add: "every morning arrival is out of its own place", "one order per crate", "the old import misfiles at least one row and shares the handbook on 0 crates".
- **`lib/claude/mission-experiences.ts` L155–160.** Dev's interview drops "errored on an overload" and says "one came back with a server error".
- **Outside this conversion (flag to the lesson owner):** `lib/claude/lessons/developer-foundations.ts` L384–386 re-queues every non-succeeded result unchanged, invalid ones included, and stores succeeded results without reading stop_reason (§2 row 31). `lib/glossary/claude.ts` L18's "three-quarters of an English word" (§2 row 29).

### What the shared kit needs
The UI needs nothing new: `TalkHand`, `RoomChoices`, `TalkPlan` (`sample`, `today`, `custom` with `Fields`/`Choices`, `onView`), `TalkDay`, `groupIssues`, `limitGuesses`/`closestLimit` with `extra`, `skillKit` with `december`. Open question: whether `TalkPlan` can open on a run result for the first-visit old-import run (§5); if not, a "Run the old import first" action on page 1.

One small logic change, needed for the cost lesson:
- **`Outcome.cents?: number` in `lib/missions/kit.ts`.** Add after `minutes` (L18); in `runDay` (L223) add `spend += result.cents ?? 0` after the `routeCents` line. Today spend comes only from `routeCents[route]`, so packing can never change the bill. Optional and defaulting to 0, so other packs are unaffected. The surcharge models the 5-minute write (1.25× base, prompt-caching). If a later version models the 1-hour mark, charge its writes at 2× base, not 1.25×, so the cost lesson stays honest. If `cents` is declined, keep the lesson to the "HANDBOOK SHARED" count and drop "spend" from the packing blame.

### Risks
- **The slash-label outcome is unverified** (§2 row 4). The softened wording is used everywhere; sharpen it only after one confirmed API check.
- **Labels in the room.** Two shelf-slot labels sit side by side. Lift one `up` and one `down`, and check at 1440×900 that neither sits under the box.
- **The 48-crate shelf.** 48 slots won't read at 1440×900; show a window onto the rows in play.
- **Cutting kinds changes saved state.** Stored shifts with `agree`, `mismatch`, `unreadable` and stored manifests with `schema`/`rule`/`nomark`/`clean` must load without errors. `storedToManifest` ignores unknown keys; check `completedShifts` and `planShift` with unknown concepts.
- **Budget re-tune** after the composition change, the price halving and the surcharge. Every single change must still fail.
- **People scripting** is the largest piece of work; rule 6 makes it part of done.
- **Parallel sessions share the checkout.** Check what's running before touching `lib/missions/kit.ts`.

### Word-count targets (no scrolling at 1440×900)

| Screen | Target |
|---|---|
| Stage 1 work (any family) | ≤ 105 words (measured from copy: 78–103) |
| Stage 1 result | ≤ 70 (choice, consequence ≤ 30, rule ≤ 20, Continue) |
| Stage 1 day end | ≤ 110 |
| Stage 2 page | ≤ 110; ≤ 125 with a sample |
| Stage 2 run result | ≤ 110 (issues grouped by setting, at most 3 shown) |
| Stage 3 before (with guess) | ≤ 100 |
| Stage 3 running | ≤ 50 |
| Stage 3 ending | ≤ 110 |

### Sources
- https://platform.claude.com/docs/en/build-with-claude/batch-processing
- https://platform.claude.com/docs/en/api/messages/batches/create
- https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons
- https://platform.claude.com/docs/en/build-with-claude/vision
- https://platform.claude.com/docs/en/build-with-claude/effort
- https://platform.claude.com/docs/en/api/errors
- https://platform.claude.com/docs/en/about-claude/glossary
- https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
- https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/multishot-prompting

---

## 9. As built (2026-12-06)

### Deviations from this brief, and why
- **40-record night, not 60.** `check-missions.cjs` requires a big day of 18 to 40 people. The night is 10 at the counter (9 waiting, 1 "no rush") and 30 crates, rows A-301 to A-330; limits are 17 staff minutes and $1.35, where the sound manifest lands at 16/17 min and 120/135¢ and every single change to it fails the night. Stage names and copy say "40-record night"; the guess's counter option counts the 9 who are waiting.
- **The old panel (`?work=panel`) is gone.** It depended on functions the rebuilt logic no longer has (`settings`, `actionsFor`, `sixtyRecordNight`). Every stage uses the shared conversation box.
- **Answer wordings.** The surface-cue guesser in `check-freight.cjs` (longest/shortest label, words shared with the speaker or the evidence, place, the proposal; fails above 70%) forced longer night wordings ("Send it straight to Claude as a live request", "Load it with the rest on the night truck", "Take it to the packing bench to fix") and a crate kind line of `Crate · {stall}`. Apostrophe stubs ("s" from "it's") and the dot separator are left out of its word overlap. Strongest cue now 67%.
- **The examples page** (stage 2) is spoken by Dev, so its line names Inez's staff ("Inez's staff check the register…") rather than quoting her.
- **No "New:" line on the day's first item**, which already has the stage intro, so the first screen stays near 110 words.
- **`invalid` items** draw from four photo stalls (not two), so two invalid crates on one day never repeat a stall; `tickets()` falls back to a walk over every stall when random draws run out.
- **Exam items: 11, not 9** (one choose-two), keys spread over a to d.

### Browser play-test (2026-12-06, 1440×900 and phone)
Fixed after playing all three stages:
- The second hint on look-alikes pointed at the wrong answer: a crate whose stall holds on the phone got "Nobody reads the archive before morning…", and a "no rush" vendor got "Nobody stands at a counter that long". Look-alikes now get a hint that tells the two apart (`twistHints`); the crate's first hint names "when it's needed".
- "Succeeded" was only under More details, so the cut-off lesson rested on a hidden word. The answer headline now reads `custom_id: … · result: succeeded`.
- A cut-off answer could end on a word boundary ("8 kg"), which looked finished; the cut now falls inside a word.
- "Watch Dev carry the crate…" was shown for a "no rush" vendor; it now says to watch them leave (or still waiting).
- "a front" (the cached part) replaced by "a start" in learner copy; the prefix "New:" line explains reuse in plain words.
- The room: stage 2 shelf pages and the morning of a played night now show all three archive rows (zoom 1.1); a finished run looks where its first blamed line acts; slot words are larger.
- Stage 2 run results show at most three lines to change (the old import's seven scrolled the box); samples are trimmed to what decides the page.
- Shorter "Needed by", transport row label and stage-3 cost line.

Still open (shared layout, not this desk): an opened "You haven't met this yet" sample on a four-option page scrolls the box by 44–162px at 1440×900; on a phone every stage-2 page scrolls inside the sheet (12–170px) and stage 1 by about 16–38px.

### Critique round (2026-12-07)
- **Tokens add up.** Requests allow max_tokens 32 (about four characters a token); a cut-off answer is a stall's whole delivery list (`Stall.full`) cut at about 128 characters, mid-word; finished answers show `"end_turn" · N of 32 tokens used`. The second night gets max_tokens 256. `check-freight.cjs` asserts the lengths.
- **Raw evidence.** The box shows raw fields only (`result.type`, `error.type`, `stop_reason` with tokens used); the meanings live in the day's "New:" line, hints and More details ("Room for the answer", "What can come back"). The ID box reads `V-▒▒ (ink, can't be read)` or `empty: nothing written`.
- **Look-alikes practise their own skill.** `Freight.skill` files the ticket under the look-alike's concept (underscore label → label, stall-first wording → prefix, blank box → vendor-id, long finished → cutoff, big legal photo → invalid, live 429/529 → retry), so a miss gets that skill's exam question; `kindOf` still returns the deciding kind. A look-alike waits until the kind it resembles was met on an earlier day (`lookAlikeOf`).
- **Live error classes (Dec 2.4).** Counter variants 3/4: someone waiting whose live request came back 529 `overloaded_error` or 429 `rate_limit_error` with `retry-after: 2`; right move: live again after the wait. New exam item `q-live-errors` (choose two: 429 and 529 vs 400/401/413). Checked against platform.claude.com/docs/en/api/errors.
- **Morning third answer.** From day 2 half the answers offer "Resend it as it is" (the real misconception for cut-off and finished answers) in place of the importer's row.
- **Cost in money.** A crate that rides stall-first pays 3¢ more (the handbook written to the cache again); on the 40-record night the old import spends $1.82 against $1.20 on the sound manifest (over the $1.35 budget). Wrong results add "Cost: N minutes of staff time".
- **Rows to fix.** The stake is "Rows to fix" everywhere; "wrong row" counts only misfiles; the old import's line lists every part and they sum to the stake (asserted).
- **Stage 2 replay** opens on the old import's lines with no "Your last choice" badges (no `start="old"`) and offers the old-import run again. The old import now checks labels at the bench, so its tag sits on a right answer on two lines (archive transport and labels).
- **Stage 3** shows what things cost and a normal night on the learner's manifest before the guess; the guess says "which limit"; the counter option says 9 of 10 (1 said no rush).
- **Bad labels.** The docs validate `params` asynchronously; custom_id sits outside `params`, so a pattern violation most likely fails the create call. Not verified against the live API; the result now says the truck turned the load away at the gate until the label was fixed.
- Crate lines are neutral (no destination), the follow-up line drops "for tonight's truck", the ttl "1h" rule shows in the packing result, the q-prefix stem says the bill rose about a quarter, q-invalid-pair's second key is a `stream: true` validation error (no stop_reason on day 2), and q-archive-job / q-paired-examples / q-resubmit lost their weak distractors and stem tells.

## Shared edits
- `lib/claude/mission-experiences.ts` (`vendor-batch-api` only): room "Loading dock"; arrival rewritten to the dock (no record IDs); Dev's reply says "one came back with a server error" (was "an overload").
- `lib/claude/orientations/batch-d.ts` (`vendor-batch-api` text only; terms unchanged): the dock framing, 38 words.
- `lib/labs/claude/vendor-batch-api.ts`: station name "Loading dock" (was "Archive batch terminal").
- `lib/claude/cases/developer.ts` (`vendor-batch-api` station only): "Loading dock" (was "Order and import queues").
- No kit changes were needed. `api_error` is already glossed (`server-error` in `lib/glossary/claude.ts`), so no glossary entry was added.
- 2026-12-07 (critique round): `lib/claude/mission-experiences.ts` (`vendor-batch-api` only): Dev's lines match the converted dock (wrong rows, half a record, a photo refused twice; points to "The importer's rule" and "Dock rules").
- Asks for the kit (not done here):
  - `components/missions/pack-skills.ts`: replace "The lessons follow the December 7, 2026 guide, so none is linked for this code." with an action ("Taking the exam on or after Dec 7? Set your exam date to see December codes and lessons."). Since 2026-12-07 a learner with no exam date sees December codes by default (`decemberGuideStart` in certcity.tsx).
  - Exam-skill popovers (`exam-skills.tsx`): lead with the mission's plain practise line and fold the lesson's "Key rule" behind "What the exam expects".
  - `lib/shifts/engine.ts proofFor`: on a replay day whose concepts' questions were all answered, it serves questions on concepts not played today; prefer re-serving today's concepts or label the question as a preview.
  - `lib/claude/cases/debriefs.ts` (`vendor-batch-api` observation) is fixed text ("retrying the one temporary failure"); build it from the day. (The "held the the 40-record night" heading is fixed here: `day.name` is now "40-record night", like other packs' names without "The".)
  - `RoomChoices`: keep the picked choice's room label pinned while the result shows.
