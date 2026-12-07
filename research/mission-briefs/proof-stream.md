# Conversion brief: proof-stream ("Repair the live proof console")

Pack `lib/missions/packs/proof-stream.ts` · mission id `printworks-stream` · track developer-foundations (CCDV-F) · scene shape `ticker` · desk `components/ticker-desk.tsx` · logic `lib/missions/proof-ticker.ts` (checked by `scripts/check-ticker.cjs`) · room `lib/scene/ticker-room.ts`, registered unkeyed as `ticker: buildTickerRoom` (`lib/scene/mission-rooms.ts:95`). The room kind is `printshop`, so the two residents are Riley James at (−3.72, 2.70) and Noel Park at (1.60, 2.54) (`mission-interior.ts:267`, interviews in `lib/claude/mission-experiences.ts:148-153`). Both run the generic loop today (`mission-interior.ts:510-512`). Local URL (not opened): `/?pathway=developer-foundations&mission=printworks-stream`.

Prepared 2026-11-29 from a read of the files above, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/exam-realism.md`, `research/cutting-table-evaluation.md` and the sibling briefs. Nothing was checked in the browser. The stage 2 and 3 numbers come from running the pack's own `playDecoder` in Node, using the transpile approach of `scripts/check-ticker.cjs` (script in the scratchpad, not committed). The docs were read on platform.claude.com and code.claude.com on 2026-11-29. The CCDV-F December 7 guide PDF was downloaded from the URL in `lib/claude/december-blueprints.ts:28` and its text extracted. Skill statements and Sample 1 are quoted from it below.

**Revision 2 (2026-11-29, after critique).** The docs were re-read on the same day: streaming (thinking example, event flow, error recovery), citations, handling stop reasons, errors (SDK error table, PHP note) and memory. The changes:
- `block-stop` is now Claude's **thinking block** ending. Paragraphs are not blocks.
- The `message_delta` end_turn variant is gone. `stop` now arrives as one network chunk carrying `message_delta` (end_turn) and `message_stop`. `cut-short` is the same chunk with `max_tokens`, so the two differ by one word: the official sample's point.
- One server story: our own thin reader, no SDK.
- Stage 2 page 3 options are balanced.
- Family A and D questions are reworked, and family C gains a real misconception and a third variant.
- The decoder opens after day 2.
- Fact rows are corrected (13, 30, 32, plus new rows 38–42).
- Rejected critique notes are in §9.

---

## 1. Value verdict: **ok** (strong once converted and the two missing ending kinds are added)

### What it trains

CCDV-F has a December 7 guide. The repo already crosswalks these codes in `lib/claude/assessment/december-alignment.ts:17-20` (`developerAlignment`: 4.1 → 4.2, 5.2 → 2.4, 3.1 → 3.1). The desk must pass the same map as `SkillCopy.december`. Without it, `skillKit` drops the lesson links for this dated track (`pack-skills.ts:34`).

| Pack code (v1.1) | v1.1 name (`blueprints.ts:83-90`) | Dec code | December skill (guide text) | Kinds (after this brief) |
|---|---|---|---|---|
| 4.1 | Trace and handle failures | **4.2** | Failure-Mode Diagnosis: "isolating whether it originates in the integration layer or in model output; and selecting a recovery that addresses the cause rather than the symptom" | whole-delta, split-mid, split-name |
| 5.2 | Integrate SDKs and transports | **2.4** | Integration Resilience: "Defects include mishandled streaming events and terminal-event semantics, retry and fallback logic that does not distinguish Anthropic's error classes (rate limits, overloaded, …)" | stop, block-stop (new), cut-short (new), overloaded (all retagged from 4.1), signed-in, visitor, ping |
| 3.1 | Operate Claude Code | **3.1** | Claude Code Operation: "the CLAUDE.md hierarchy and precedence, settings.json …" (also touches Dec 3.2, "Skill, plugin, Rules file, hook …") | proof-test, billing |

Crosswalk to pass: `december: { "4.1": "4.2", "5.2": "2.4", "3.1": "3.1" }`.

**Retag (pack change).** `stop` and `overloaded` are tagged 4.1 today (`proof-stream.ts:83`, `:87`). The December guide files terminal-event semantics and the overloaded error class under Integration Resilience (2.4), not Failure-Mode Diagnosis (4.2). Set `objective: "5.2"` on `stop` and `overloaded` and on the two new ending kinds. Move `q-stop` and `q-overloaded` to `"5.2"` too. The repo's own Dec 2.4 lesson covers exactly these (`lib/claude/lessons/developer-foundations.ts:568-574`: "Treat message_stop as the end of a stream and read stop_reason from message_delta").

**Weak fit, flagged.** `visitor` (authorize the browser channel) sits under 5.2 → 2.4 by the alignment map. The guide's closest text is Dec 2.2, "what content crosses the application boundary". The repo can't express that without a second code. Leave it at 5.2 and name the boundary idea in its `examTerm`.

Weight: December domain 2 is 20% of the exam, domain 4 is 10% and domain 3 is 8%.

### The official sample this mission must meet
CCDV-F Dec-7 Sample 1 (Domain 2) is this mission's lesson almost word for word. A support app "treats the first content_block_stop event as the end of the response; it never reads the stop reason". The key is B: "Treat message_stop as the terminal event and read the stop reason from message_delta, so that a response stopped at the output limit is flagged rather than shown as complete." Today the mission teaches neither half by hand. No slice is a `content_block_stop` and no slice is a `message_delta`. Only `q-stop` mentions it, on day 1's exam card. This is the biggest gap. The fix is two new kinds and a reshaped `stop` (change 2 below): first half `block-stop`, second half `stop` against `cut-short`.

### What a learner gets that a practice question can't give
- **A hole you made, in the customer's own proof.** Show half an event, and the preview on the back wall prints "Proof approved for [A3 only.]" with the lost words in a dashed red box. An exam item says "words go missing at read boundaries". Here the learner causes the hole and sees exactly where.
- **The two-step frame.** A cut event comes back as "Another slice of Hana's poster just arrived" with the first piece still in the tray. The learner decides twice. Once frames can be cut into three pieces (change 4), the second decision is a real one. Buffering across chunk boundaries is felt, not read.
- **Filed is final.** The preview's bar turns FILED FINAL, DRAFT or red FILED · NOT FINISHED. Marcus's long proofs make Claude think first, so block 0 of the reply is its thinking, which customers never see. Filing at the first `content_block_stop` files his program **blank**, and the empty sheet goes into Riley's rack.
- **One word decides.** The same slice (`message_delta` then `message_stop`) arrives for Hana and for Joan. Hana's says `end_turn` and Joan's says `max_tokens`. Both previews look finished. Only the stop reason tells the learner to file one and draft the other.
- **Leaks have a face.** The visitor's screen on the rail goes red with "VISITOR · GOT THE PROOF", and the gate strip pulses red. When Hana's browser asks for Marcus's program, the screen reads "HANA · GOT MARCUS'S PROOF".
- **"Works on my machine".** On the rule board, the proof-test rule shows LOADED for Noel and MISSING for Ada and CI (after change 6), and LOADED IN BILLING when it sits in the root CLAUDE.md. Three scopes, side by side, in one room.

### What is missing or weak (each with its fix in this brief)
1. **The hop is muddled.** Riley says "The backend always has the whole proof. It's the trip to the browser that loses them" (`proof-stream.ts:533`, `:582`, `mission-experiences.ts:150`). Meanwhile the ticker shows Claude's raw provider events (`event: content_block_delta`) being read by a console that also drops pings "on the backend" (`:76`). If the backend already had the whole proof and translated events, the browser would never see provider frames. *Change:* one hop, one story, used in every paper, line, examTerm and exam stem that describes the print shop. **The console is our own thin reader on our server.** It holds the Claude key, reads Claude's raw HTTP stream (no SDK), builds the preview, and sends customers' browsers our own events over a signed-in socket. "The capture" (a recording of what Claude sent) has every word, and the loss happens in our console's reader. The honest aside, under More details only, is: "The SDK's stream helper would do this framing for you; our console reads the raw stream itself." Places to keep in line: the family A paper (§4.1), the family C bridge paper and the signed-in examTerm (§4.3, §2 row 16), and the q-visitor stem (§7). See §2 rows 1 and 2 for the reworded lines.
2. **No terminal-event trap by hand** (see the official sample). *Change:*
   - Add kind `block-stop`: the `content_block_stop` that ends **block 0, Claude's thinking**, on a proof whose request asks Claude to think first (extended thinking). Nothing is on the preview yet. Right answer: keep the proof open. This is exactly the docs' own thinking example: the thinking block is index 0, and its `content_block_stop` comes before the text block at index 1.
   - Reshape `stop`: its slice is one network chunk carrying two whole events, `message_delta` with `stop_reason: "end_turn"` and then `message_stop`. Right answer: file it.
   - Add kind `cut-short`: the same chunk with `stop_reason: "max_tokens"`. The preview text looks complete. Right answer: draft it and rerun with a higher limit.
   - `stop` and `cut-short` differ by one word, so "message_delta means draft" can't be learned by pattern, and the learner has to read the stop reason.
   - A chunk carrying two events also reinforces family A's rule (a chunk is not an event).
3. **Every slice offers the same five moves** (`proof-ticker.ts:19-25`), and the file lane's question names the move ("Does the proof-test rule load with it?", `ticker-desk.tsx:108`). *Change:* four questions, one per family, with three answers each (§4). The file lane becomes a diagnosis ("Will Claude have the rule?"), not a per-file glob test.
4. **The second step of a cut event always has the same answer.** The follow-up is always a whole event, so "print" is always right. *Change:* one cut in three arrives as three slices (`next.next`). The middle slice has no ⏎⏎ yet, so the right answer is to keep it again.
5. **The visitor's arrival line gives the answer away.** "Somebody opened the live proof page without signing in." (`proof-stream.ts:422`). *Change:* the same line for every socket item. The session line and the "Asking for" line in the box carry the difference. Add the real misconception, hiding the proof in the page (q-visitor b), as an answer. Add a second `visitor` variant: Hana, signed in, asks for Marcus's program. The learner has to read who is asking *and* for what ("authorized for that proof", the exam key's wording).
6. **The personal-settings model is wrong.** `routeFromDecoder` treats `rule: "personal"` as missing for everyone, Noel included (`proof-ticker.ts:89`). The normal run then fails Noel's own proof test. A rule in Noel's `~/.claude/rules/` does load in Noel's sessions ("Personal rules in `~/.claude/rules/` apply to every project on your machine", memory docs). It is "settings" in name only: rules are not settings (§2 row 20). *Change:* name the owner (Noel). Personal loads the rule iff `slip.who === "Noel Park"`. The lesson becomes "it works on Noel's laptop and nowhere else", which is the real failure.
7. **The file lane is a yes/no glob test with no near miss.** It asks the learner to play the rule loader, which a practice question does as well. The 3.1 skill the exam tests (q-wind-rules, q-root-rules) is *where an instruction lives and whose sessions it reaches*. *Change:*
   - Family D becomes a diagnosis with three answers, each a real reason: "Yes, it loads", "No, it's only on Noel's laptop", "No, this file isn't a proof test" (§4.4). The right answer depends on whose session and which path. That is also what the room's who-chips show (LOADED for Noel, MISSING for Ada and CI).
   - The `billing` kind gets a second path, `packages/programs/tests/unit/totals.test.ts` (a test, but not a proof test), as the near miss.
   - Give the rule some content ("Replay the recorded capture, cut at several places. Never call the live API.") so a missing rule has a visible cost, and so the rule ties back to this mission.
8. **Words before the first action.** On today's first work screen the guide card is expanded, the unlock note, the slip card with three facts and a paper, and five buttons with details run past 160 words. *Change:* layout A, about 110 words (§8).
9. **Stage 2 is one long form**, opened after a day that covered two of five settings. *Change:* `TalkPlan`, one setting per page, with a sample for unmet kinds (§5).
10. **Stage 3 is watched.** *Change:* `TalkDay` with a guess and a headline against the old console (§6).
11. **People don't act.** *Change:* the room drives the residents (§3).
12. **Exam items.** 4 of 10 have the right option strictly longest, keys run a:4 b:2 c:3 d:1, and stems have a median of 59.5 words. Two rationales are wrong or out of date (§7).
13. **Generic goal label.** `goalLabels` prints "Every slip got the right reply" (`kit.ts:200`). Use the desk-local `goalText` patch, as the market-bulletin brief does: "Every slice, screen and file went the right way".

**Kinds after this brief (12):** whole-delta, split-mid, split-name, ping, stop, block-stop (new), cut-short (new), overloaded, visitor, signed-in, proof-test, billing. Cut nothing. `split-name` is close to `split-mid`, but it is the case that breaks "just wait for the `data:` line" heuristics, and it shares their question.

**Unlock order (pack change):**
- Day 1 = whole-delta, split-mid, stop, block-stop: the tape alone, as two contrast pairs (whole against cut, end of the reply against end of a block).
- Day 2 = ping, cut-short, signed-in, visitor, proof-test.
- Day 3 = split-name, overloaded, billing.
- Keep `size: (n) => n === 1 ? 5 : 6`.

**The decoder opens after day 2, not day 1** (desk change). In `ticker-desk.tsx:59`, set `decoder: counted > 1`. The tab note reads "After your second day", and the "Wire the decoder" button shows at the end of the second counted day, not on `hand.firstCounted`. By then the learner has met a kind for each of the five settings by hand. Only `overloaded` (page 3) and `billing` (page 5) need samples (§5), so stage 2 stays experience-first. Day 3 can still be played before or after the decoder.

---

## 2. Fact check

Sources: Streaming https://platform.claude.com/docs/en/build-with-claude/streaming · Citations https://platform.claude.com/docs/en/build-with-claude/citations · Handling stop reasons https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons · Handle errors https://platform.claude.com/docs/en/api/handle-errors · Errors https://platform.claude.com/docs/en/api/errors · TypeScript SDK https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript · Authentication https://platform.claude.com/docs/en/manage-claude/authentication · Memory/rules https://code.claude.com/docs/en/memory · Settings https://code.claude.com/docs/en/settings · Skills https://code.claude.com/docs/en/skills · SSE framing (WHATWG, not Anthropic) https://html.spec.whatwg.org/multipage/server-sent-events.html

| # | Claim (where) | Verdict | Source | Corrected wording (if needed) |
|---|---|---|---|---|
| 1 | "The backend always has the whole proof. It's the trip to the browser that loses them" (`proof-stream.ts:533`, `:582`; `mission-experiences.ts:150` "Our backend gets the whole proof every time. It's the browser preview that loses words") | **Inconsistent** with the ticker (provider frames read by a server-side console that drops pings, `:76`) | Streaming page (raw provider event format) | `copy.first`: "Customers watch their proofs come up live, and on long ones words go missing. The capture shows Claude sent every word. Our console loses them on the way to the preview." Interview: "The capture shows Claude sent the whole proof every time. Somewhere between the wire and the customer's preview, words drop out." |
| 2 | Context paper "Whole proof at the backend … The backend received the complete proof" (`:524`) | Same issue | — | Title "The capture", text "The recording of what Claude sent has the whole proof: “…”." |
| 3 | SSE frames: `event: content_block_delta` + `data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":…}}` + blank line (`:114`) | Correct | Streaming page, raw example (`event: content_block_delta` / `data: {"type": "content_block_delta","index": 0,"delta": {"type": "text_delta", …}}`) | Keep. New helper `deltaFrame(text, index = 0)`. Jobs that think first (Marcus's program, `thinks: true`) send their text deltas at `index: 1`, because block 0 is the thinking block (row 38) |
| 4 | `message_stop` frame `data: {"type":"message_stop"}` (`:115`) | Correct | Streaming page | Keep |
| 5 | Error frame `event: error` / `{"type":"error","error":{"type":"overloaded_error",…}}` (`:116`) | Correct (message text is fiction; docs show "Overloaded") | Streaming page, Error events | Keep |
| 6 | Ping frame `event: ping` / `{"type":"ping"}` (`:117`) | Correct | Streaming page ("Event streams might also include any number of `ping` events") | Keep |
| 7 | "An event ends at the blank line, not where a chunk ends" (`:66`, `:72`) | Correct (SSE spec, not Anthropic docs) | WHATWG: a blank line means "Dispatch the event"; "If the file ends in the middle of an event, before the final empty line, the incomplete event is not dispatched." | Keep. Label it the SSE rule in More details |
| 8 | "Parsed on its own it fails, and its words drop out of the preview" (`:66`) | Correct (a JSON parse of half a `data:` line fails) | — | Keep |
| 9 | Ping note: "A ping keeps the connection alive and carries no words" (`:76`) | **Partly unverified.** Docs give no purpose for pings | Streaming page (silent on purpose); "your code should handle unknown event types gracefully" (Other events) | "A ping carries no words and changes nothing about the proof. Read it on our server and go on; the browser only gets the events the preview uses, in our own format." |
| 10 | "message_stop is the only sign a proof is finished" (`:81`) | Correct | Streaming page, event flow: "4. A final `message_stop` event"; Dec-7 Sample 1 rationale "message_stop is the terminal event" | Keep. Add to the stop note: "content_block_stop only ends one block, and message_delta carries the stop reason, which can say the reply was cut. A closed connection isn't a finished reply either: check that message_stop arrived." (row 41) |
| 11 | New `block-stop` note: "content_block_stop closes one block, not the message" | Correct | Streaming page: "each of which has a `content_block_start`, any number of `content_block_delta` events, and a `content_block_stop` event"; the thinking example (row 38); Dec-7 Sample 1 rationale | Note: "This ends block 0, Claude's thinking, not the reply. Marcus's words come next, in block 1. Only message_stop ends the reply." examTerm "content_block_stop ends a block; message_stop ends the message". **Never** say paragraphs are blocks: paragraphs are newlines inside one text block (row 39) |
| 12 | New `cut-short` note: stop reason lives in `message_delta`; `max_tokens` means cut at the limit | Correct | Streaming page: "One or more `message_delta` events, indicating top-level changes", raw example `{"type": "message_delta", "delta": {"stop_reason": "end_turn", "stop_sequence": null}}`. Stop reasons page: `stop_reason` is "null in the initial message_start event · Provided in the message_delta event · Not provided in any other events". For max_tokens: "Raise `max_tokens` or continue the response", and "append a notice so the reader knows the output is incomplete". Dec-7 Sample 1 key B | Note: "The stop reason says Claude ran out of room (max_tokens). The text looks finished but isn't. Show it as a draft, so Joan knows it's incomplete, and rerun it with a higher limit." examTerm "Read stop_reason from message_delta; max_tokens means truncated" |
| 13 | Overloaded note: "An overloaded error partway through means we have half a proof … run it again" (`:86`) | Correct | Errors page: "an error can occur after the API returns a 200"; 529 `overloaded_error` "The API is temporarily overloaded"; "The SDK doesn't retry an error in a stream." | Add: "Nothing retries a stream that has started, so the console has to." **Error recovery is left out** of the room and of q-overloaded. If it is ever mentioned, it must keep the docs' model split: for Claude 4.5 and earlier, put the partial response in an assistant message; for Claude 4.6 and later, "add a user message that instructs the model to continue from where it left off". Thinking and tool-use blocks "cannot be partially recovered" (Streaming page, Error recovery) |
| 14 | `overloaded` examTerm "A mid-stream error event: surface it, keep partial output out of final records" (`:87`) | Correct | as above | Keep, objective → 5.2 |
| 15 | Visitor note: "Check the session on the backend before a single event goes out. The provider key stays on our server either way." (`:91`) | Correct (practice; key rule documented) | Authentication, Browser-based applications: "Call the Claude API from your own back end … your web front end calls your back end, which holds the key" | Keep |
| 16 | Signed-in note / examTerm "Bridge SDK stream events to an authenticated WebSocket" (`:96-97`) | Correct practice, but **contradicts the one-server story** (our console uses no SDK) | same | examTerm: "Our server reads Claude's stream and sends its own events over an authenticated socket". Note: "Our server checked Hana's session and her proof, then sent her our own events, live. The Claude key never left the server." |
| 17 | Proof-test note: "A committed project rule whose paths cover both proof-test folders does that" (`:101`) | Correct | Memory: "Rules can be scoped to specific files using YAML frontmatter with the `paths` field"; "A path-scoped rule loads when Claude uses the Read, Write, or Edit tool on a matching file"; project instructions are shared "via source control" | Keep |
| 18 | "One person's settings don't travel with the repo" (`:101`), and stage 2 option "One person's own settings" (`proof-ticker.ts:66`), paper "Today it lives in one person's own settings" (`:523`), Noel interview "The proof-test rule lives in one person's settings" | **Wrong term.** Instructions live in CLAUDE.md or rules files, not settings | Settings: "To give Claude standing instructions, use CLAUDE.md files or the --append-system-prompt flag"; Memory: "Personal rules in `~/.claude/rules/` apply to every project on your machine" | "Noel's own rules folder (`~/.claude/rules/`) is on his laptop only; it doesn't travel with the repo." Fix all four places |
| 19 | Billing note: "Root project instructions would load it here and in every other session" (`:106`) | Correct | Memory: CLAUDE.md files "in the directory hierarchy above the working directory are loaded at launch"; rules without `paths` "are loaded at launch with the same priority as `.claude/CLAUDE.md`" | Keep |
| 20 | Personal rule never loads, even for its owner (`proof-ticker.ts:89`) | **Wrong model** | Memory, user-level rules (row 18) | `rule === "personal" ? slip.who === "Noel Park"`. Noel's copy is path-scoped, so it stays out of billing |
| 21 | Stage 2 `rule: "scoped"` detail lists both globs (`proof-ticker.ts:68`) | Correct glob syntax | Memory, glob table (`src/**/*` …) | Shorter: `paths: packages/*/tests/proof/**` |
| 22 | Stage 2 bridge option "Give each browser the provider key: screens stream straight from the provider" (`proof-ticker.ts:62`) | Correct as a distractor | TS SDK: browsers "disabled by default to avoid exposing your secret API credentials"; Auth: "Anyone who uses a webpage can read an API key in that page's code" | Failure text must name the key: "Our Claude key went to every browser; a visitor could read it from the page." |
| 23 | q-split-read stem: "the backend log shows `message_delta {\"stop_reason\":\"end_turn\"}`" (`:310`) | **Shape wrong.** stop_reason sits inside `delta` | Streaming raw example: `{"type": "message_delta", "delta": {"stop_reason": "end_turn", …}}` | "the backend log shows a `message_delta` whose `delta.stop_reason` is `end_turn`" |
| 24 | q-split-read "the SDK's finalMessage() holds complete JSON" (Node backend) | Correct | TS SDK: `const message = await stream.finalMessage();` | Keep |
| 25 | q-alert-chunks "the Python SDK's `messages.stream()` helper" (`:358`) | Correct | Streaming page: Python `with client.messages.stream(...)`, `stream.get_final_message()` | Keep |
| 26 | q-translate "saw CORS errors until it added the anthropic-dangerous-direct-browser-access header" (`:370`) | Correct | Auth: "A request sent directly from a browser is a cross-origin (CORS) request. The API accepts one only when it includes the `anthropic-dangerous-direct-browser-access: true` header. The TypeScript SDK sends this header when you set `dangerouslyAllowBrowser`" | Keep |
| 27 | q-translate b rationale "A build-time variable still ships the key in the bundle. The header permits the browser call; it does not protect the credential." | Correct | same | Keep |
| 28 | q-stop c rationale "message_start opens the message; it doesn't say how long the message will be" | Correct | Streaming: "`message_start`: contains a `Message` object with empty `content`" | Keep (rewritten item §7) |
| 29 | q-stop d rationale "max_tokens doesn't decide how many content blocks a reply has" | Correct | Streaming: blocks are a series, each with its own index | Keep |
| 30 | q-overloaded b "retry the request with backoff" | Correct | Errors: SDK retries "429, and 500 and above" for requests, but "The SDK doesn't retry an error in a stream" | Explanation adds: "With an SDK, the error event surfaces as an API error (APIStatusError in Python, APIError in TypeScript) whose error body has type overloaded_error. The SDK doesn't retry an error in a stream." (Errors page, SDK error types table: "An error event in a stream" maps to `APIStatusError` in Python and `APIError` in TypeScript.) |
| 31 | q-wind-rules c glob `**/tests/wind/**` matching both packages; a "Personal files are not in the repository"; d "A conversation is not shared configuration" | Correct | Memory (paths, user instructions "Only you (all projects)") | Keep |
| 32 | q-root-rules c rationale "A Skill loads when invoked or judged relevant, so the convention depends on someone choosing it rather than loading with matching files" | **Correct** (revision 2 retracts the "out of date" verdict). Memory: skills "only load when you invoke them or when Claude determines they're relevant to your prompt". Skills: `paths` holds "Glob patterns for the files that activate this skill", but the docs don't say whether a match loads the full skill | Memory; Skills | Keep the original rationale. Don't claim either way about `paths` on skills |
| 33 | q-root-rules d rationale "settings.json holds permissions, hooks, environment variables and model choice, not natural-language guidance" | Correct | Settings (row 18 quote) | Keep |
| 34 | q-replay, q-whole, q-visitor claims | Correct (practice, plus rows 7 and 15) | — | Keep (lengths rewritten §7) |
| 35 | Glossary "streaming": "message_stop marks the end" (`lib/glossary/claude.ts:27`) | Correct | Streaming page | Add `content_block_stop` and `message_delta` to `forms` with plain text: "content_block_stop ends one block of the reply; message_delta carries the stop reason; only message_stop ends the reply." |
| 36 | Glossary "overloaded_error": "(status 529) … retry with growing pauses" (`claude.ts:33`) | Correct | Errors page | Keep |
| 37 | The printworks, customers, proofs, capture, fixture message "Fixture upstream overloaded", s-44xx sessions | Fiction | — | Keep |
| 38 | New: "Marcus's proofs make Claude think first; block 0 is its thinking, and its content_block_stop comes before any words" (`block-stop`) | Correct | Streaming page, "Streaming request with thinking": `content_block_start` index 0 `{"type": "thinking", …}`, then thinking deltas and a `signature_delta`, then `content_block_stop` index 0, then `content_block_start` index 1 `{"type": "text", …}`. Also: "a special `signature_delta` event is sent just before the `content_block_stop` event" | Keep. The preview shows only `text_delta` words, so it is blank at this point. Stage 2's `text` option says "text_delta", not "content_block_delta", because thinking deltas are content_block_delta too (row 42) |
| 39 | Superseded (revision 1): "Marcus's second paragraph is a second content block"; q-stop "since a prompt change, about 1 in 9 replies has two content blocks" | **Wrong** | Streaming page (blocks are text, thinking, tool_use, server tool results…); Citations: "When citations are enabled, responses include multiple text blocks with citations" | Removed. Several blocks come from thinking, citations, and tool or server-tool use, not from paragraphs or a prompt change. q-stop is now grounded in thinking (§7) |
| 40 | Superseded (revision 1): q-cut-short d rationale "A max_tokens stop is deterministic … the same request stops the same way" | **Unverified, overstated** | Stop reasons page: "Raise `max_tokens` or continue the response"; it says nothing about determinism | "max_tokens isn't a transient error: a retry at the same limit can stop the same way, and the fix is a higher limit or a continuation." |
| 41 | New: "A closed connection isn't a finished reply; check that message_stop arrived" (stop and overloaded notes, stage 2 page 3 `close` blame) | Correct | Errors page, PHP section: "If the server closes the connection in mid-stream, the stream ends with no error. Check that a `message_stop` event arrived." | Use the plain form in the room. In any exam rationale, cite it as the docs' advice, not a PHP-only quirk |
| 42 | New: stage 2 page 2 `text` option "Only text_delta words" | Correct | Streaming page: thinking content arrives "through `thinking_delta` events" inside `content_block_delta`; text arrives as `text_delta` | Use "text_delta" in the detail |
| 43 | New: `stop` slice is one network chunk carrying two events (`message_delta` then `message_stop`) | Correct | WHATWG SSE: each empty line dispatches an event; nothing ties events to network chunks. Streaming raw example order: `message_delta` immediately before `message_stop` | Keep |

---

## 3. What the room shows and must keep

**Way of answering:** way 4, "work the thing first, then decide" (`mission-map.md:392`). The doing is reading the raw tape and holding a piece until its event is whole. The tape must stay **verbatim**: ⏎ for each newline, ✂ where the network cut, the JSON exactly as Claude sends it. The cut event must stay a **two-step (sometimes three-step) encounter** with the piece visibly waiting in the tray. Answers are given in the box, not on room markers: the answers are actions whose results land at places, not places to choose. `RoomChoices` would only duplicate the room's own signs.

**What the room carries of the lesson (keep all of it):**
- The tape strip: the last four slices, stamped HELD / PRINTED / DROPPED / FINAL / WORDS LOST / GARBLED / STALLED (`ticker-room.ts:30-39`).
- The buffer tray: up to three yellow cards, one per held piece (`:123-131`). It is the only place "buffer" is concrete.
- The proof preview, which is the consequence: whole words, dashed red gaps for lost words, red-filled garbled fields (`{"type":"ping"}`), and a status bar (LIVE / STALLED / FILED FINAL / PROVISIONAL / FILED · NOT FINISHED).
- The gate and three screens: two signed-in, one visitor. Red border and "VISITOR · GOT THE PROOF" on a leak.
- The rule board: each file with LOADED / MISSING / NOT LOADED / LOADED IN BILLING.

**Changes:**
- Rename the visible "PROVISIONAL" to **DRAFT**, to match the answers. The sign (`:141`) reads "DRAFT · NOT FILED". The bar reads "DRAFT · CLAUDE OVERLOADED" for an error and "DRAFT · CUT AT THE LIMIT" for `cut-short` (scene status gains `"draft-cut"`), and `filed-wrong` reads "FILED · NOT FINISHED". `TapeMark` "provisional" is relabelled "DRAFT".
- After a correct `block-stop`, the bar shows "LIVE · CLAUDE'S THINKING DONE" (status stays `live`, add a `note` field), so keeping the proof open is visible. On `block-stop` + final, the bar reads "FILED · BLANK" and the preview sheet stays empty.
- Gate strip: amber, reading "CHECKED IN THE PAGE", when a proof was sent under a page cover (the new `cover` route, §4.3). The visitor screen's label reads "HANA · GOT MARCUS'S PROOF" for the wrong-proof variant.
- The rule board: rows are the two proof-test paths plus one "other files" row showing the latest non-proof path (`billing.ts` or `tests/unit/totals.test.ts`). Each row gains a who-chip (Noel / Ada / CI) showing whose session loaded it, so "only on Noel's laptop" can be seen.
- `focus()` and `zoom`: follow the latest move. Tape slices go to the tray (held) or the preview (printed or filed). Socket items go to the screens, files to the board. Zoom 1.6. The box docks bottom-left in layout A, so check at 1440×900 that the preview (x 3.6) and the screens (x 5.3–6.7) stay clear of it.

**People act out the work.** `buildTickerRoom(kit, scene, room, residents)` returns `drivesResidents: residents.length > 0` and runs two `Routine`s (`lib/scene/routine.ts`), as `catalog-room.ts:358-359` does:
- **Noel** (residents[1], frontend engineer) stands at the tape between the teleprinter and the tray (≈ x 2.1, z −1.35, facing the tape). On each tape move he `work`s at the tray ("pack") when a piece is held, turns to the preview with `Interact` when words print, and steps back shaking his head (`walk(0,0)` plus a turn) on WORDS LOST or GARBLED. On socket items he walks to the gate (≈ x 4.5, z 0.4) and `act("Idle_Talking_Loop")` facing the screens.
- **Riley** (residents[0], owner) works a proof rack next to the preview (new prop: a wire rack at ≈ x 3.0, z −1.0). When a proof is FILED FINAL she `act("PickUp_Table")` and lays a green proof in the rack. On FILED · BLANK she holds up an empty sheet. On a DRAFT she walks to the teleprinter and `Interact`s (she runs it again). On FILED · NOT FINISHED a red proof goes in the rack and she turns to the camera. On a file item she stays at the rack.
- Between items both run a short round: Noel types at the teleprinter keys, and Riley browses the rack.

---

## 4. Stage 1 design: `tickerStory: HandStory<Slip>` in the desk

Shared settings: `title: "The ticker"`, `open: "Start the ticker"`, `nextLabel: "Next off the ticker"`, `conceptOf: (slip) => slip.kind`. For the second and third pieces of a cut event, `conceptOf` returns the parent's kind, so the skill tally counts one event. `intro`: "Each slice is a piece of Claude's reply, as the network delivered it. Decide what the console does with it before any customer sees it." (25 words).
`readings`: `[{ value: "N garbled or misfiled", bad }, { value: "N shown to a visitor", bad }]`, each only when above 0.
`scene`: `({ done }) => reaction(tickerScene(done.map(({ item, route, correct }) => ({ slip: item, route, correct }))))`.
Answers are shuffled per item with `arranged(slip.id, answers, (a) => a.route)`. Results append nothing (`resultNote` unused).

Kinds that look alike share a speaker template, a box shape, a question, answer labels and hints. The wording never tells them apart. The four families:

### 4.1 Family A: text on the tape (whole-delta, split-mid, split-name, and every follow-up piece)

**Speaker:** Noel Park, Frontend engineer.
- First piece: "A slice of `${first}`'s `${job}` just came off the ticker. `${first}`'s preview is about to show whatever the console makes of it." Example: "A slice of Hana's A3 poster just came off the ticker. Hana's preview is about to show whatever the console makes of it." (22 words)
- Follow-up piece: "Another slice of `${first}`'s `${job}` just arrived. The piece you kept back is still in the tray." (17 words)

**Evidence** (`box`):
- `kind`: "The slice off the ticker". Only on the learner's first tape item, a one-line legend follows: "⏎ line break · ✂ where the network cut". After that, the legend lives in "Your job" (the pinned steps) and is not repeated. This cuts about 8 words from every later screen.
- `headline`: `visible(slip.tape) + "✂"`, rendered raw (monospace, `white-space: pre-wrap`, `overflow-wrap: anywhere`; see §8, kit need K1).
- `lines` (at most two): `["In the tray", visible(slip.buffer)]` (only when a piece is waiting), and `[`${first}'s preview so far`, sofar ? “…” : "blank"]`.
- `papersLabel: "More details"`. Papers:
  - **The capture**: "The recording of what Claude sent has the whole proof: “Proof approved for A3 only.”"
  - **How an event looks**: "Each event is an `event:` line and a `data:` line, ended by an empty line (⏎⏎). That's the SSE format Claude streams in. Our console reads the raw stream itself; the SDK's stream helper would do this framing for you."

**Question:** "What does the console do with this slice?" (8 words). It is neutral: no "yet" leaning toward the hold answer.

**Answers** (labels 5 / 5 / 4 words, details 5 / 6 / 6; the right answer changes item by item):

| Label | Detail | Route | Right for |
|---|---|---|---|
| Show it on the preview | Its words go up now. | `print` | whole-delta, and the last piece of a cut event |
| Keep it in the tray | It waits for the next slice. | `hold` | split-mid, split-name, a middle piece |
| Skip it, keep going | A bad slice shouldn't stall things. | `block` | never (the "skip what won't parse" misconception, q-whole b) |

**Hints** (same for the whole family):
1. "Look at the very end of the slice, just before ✂. What's there?"
2. "An event is complete only when its empty line (⏎⏎) arrives. Until then, the pieces belong together."

**Rule after a right move** (`rightRule`):
Each rule attaches the exam term once, in brackets after the plain words (concreteness fading):
- whole-delta: "A complete event goes on the preview straight away (an SSE event ends at its empty line)."
- split-mid: "Half an event can't be read. It waits in the tray (the parser's buffer) until its empty line ends the event."
- split-name: "Even an event's name can be cut. It waits in the buffer for its empty line, like any other piece."
- follow-up print: "With the piece from the tray, the event is complete. Its words go up."

**Consequence texts to reword** (`rightText` / `tapeWrong` in the pack, using the answers' words):
- hold (right): "The slice waits in the tray. With the next one, it makes a complete event."
- print (right, with buffer): "With the piece from the tray, the event is complete: “A3 only.” came up on Hana's preview."
- print (right, no buffer): "“Proof approved for ” came up on Hana's preview, whole."
- split + print: "It was shown before its empty line arrived. Half an event can't be read, so “A3 only.” never reached Hana's preview."
- split + block: "You skipped half an event, and “A3 only.” with it. Hana's preview has a gap."
- whole + hold: "A complete event waited in the tray. “Proof approved for ” stayed off the preview, and Hana's proof stood still."
- whole + block: "You skipped a complete event. “Proof approved for ” is missing from Hana's preview."

**Three-piece cuts (pack change).** In `slipFor`, when `split-mid` gets `cut % 4 === 3`, cut the frame at two points (the variant-0 offset 78 and `frame.length - 6`). Chain `next.next`. The middle piece is `kind: "split-mid"` with `buffer` = the first piece. The last piece is `kind: "whole-delta"` with `buffer` = the first two. `playTicker` already walks `slip.next` chains, `TalkHand` already follows `outcome.follow` repeatedly, and `tickerScene` counts the tray (it decrements one per print; change that to reset to 0 on a print with `buffer`).

### 4.2 Family B: something other than text (ping, stop, block-stop, cut-short, overloaded)

**Speaker:** Riley James, Print shop owner (she files proofs). Same line for all five: "This just came through on `${first}`'s `${job}`. Before I file anything, tell me what it means for the proof." (19 words). Set `people.why` to Riley for ping, stop, block-stop, cut-short and overloaded.

**Evidence:**
- `kind`: "What came through on the ticker"
- `headline`: `visible(slip.tape)`, raw (K1). These frames are always whole, so there is no ✂. The `stop` and `cut-short` slices carry two events, so the headline is two frames (≈ 230 characters of mono). Measure at 1440×900 (§8 risks).
- `lines`: `[`${first}'s preview so far`, “…” | "blank"]`. **On the learner's first family B item only**, a second line shows the order Claude sends things, glossed in plain words: `["How a reply arrives", "it opens · each block (start, words, block stop) · stop reason · message_stop"]`. It is a reference, not a key: it doesn't say which of the three answers fits, and the learner still has to find the event in the list. After the first item it moves under More details.
- Papers:
  - **The capture** (as in A).
  - **The order Claude sends things**: "message_start; then each block of the reply (content_block_start, its content_block_delta events, content_block_stop); then message_delta, which carries the stop reason; then message_stop. Pings can come at any time."
  - For `block-stop` only, **Why Marcus's preview is blank**: "Long proofs ask Claude to think first (extended thinking). Its thinking is block 0 of the reply and never goes on the preview; the proof's words come in block 1."

**Frames (pack):**
- `blockStopFrame(i) = 'event: content_block_stop\ndata: {"type":"content_block_stop","index":' + i + '}\n\n'`
- `endTurnFrame = 'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn","stop_sequence":null},"usage":{"output_tokens":15}}\n\n'`
- `maxTokensFrame = 'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"max_tokens","stop_sequence":null},"usage":{"output_tokens":1024}}\n\n'`
- `stop` slice: `endTurnFrame + stopFrame`. `cut-short` slice: `maxTokensFrame + stopFrame`. Both are one network chunk carrying two whole events.

**Per kind:**
- `block-stop`: `blockStopFrame(0)` on a job with `thinks: true` (Marcus's program), `sofar = ""`. It always comes before that job's first text delta in the day plans, and the job's text deltas carry `index: 1`.
- `stop`: `sofar = proof` (the whole text).
- `cut-short`: `sofar = proof` as well (Joan: "Bleed is 3 mm on every edge."). The preview looks finished on purpose, so only the stop reason tells it apart from `stop`. This matches the exam sample, where the truncated reply is "shown as complete". The consequences never invent the missing text: "the rest of the proof never came".
- The old variant 2 (`message_delta` end_turn alone, right answer "keep it open") is **dropped**. After an end_turn `message_delta`, only `message_stop` remains, so filing early loses nothing and the trap had no honest cost.

**Question:** "What does this mean for `${first}`'s proof?" (7 words)

**Answers:**

| Label | Detail | Route | Right for |
|---|---|---|---|
| It's done: file the proof | Claude has finished this proof. | `final` | stop |
| It's cut short: draft it, rerun | Nothing is filed as final. | `provisional` | overloaded, cut-short |
| Nothing yet: keep it open | Note it here and carry on. | `block` | ping, block-stop |

Labels are 5 / 6 / 5 words and details 5 / 5 / 6. "Cut short" covers both an overload and a max_tokens stop without calling max_tokens a failure. The "show it on the preview" route (`print`) is left out on purpose. For ping it is a real misconception, but stage 2's "What reaches the preview" page teaches it, where it is the setting at fault.

**Hints** (same for the family):
1. "Read each event's name, and if one carries a stop reason, read that too."
2. "Only message_stop ends a reply. An error before it, or a stop reason of max_tokens, means the proof was cut short. Anything else changes nothing for the customer yet."

**Rule after a right move** (plain words first, exam term after):
- ping: "A ping carries nothing for the customer. Note it here; the browser never sees it."
- stop: "message_stop means the whole reply is in, and end_turn says Claude finished on its own."
- block-stop: "content_block_stop ends one block (here, Claude's thinking), not the reply. Wait for message_stop."
- cut-short: "A max_tokens stop reason means Claude ran out of room. The text looks finished and isn't."
- overloaded: "An error before message_stop means the proof is partial: a draft, rerun after a short wait. A closed connection isn't a finished reply."

**Consequences (reword in the pack; results use the answers' words):**
- ping + block (right): "The ping was noted here and the proof stayed open. Nothing reached the customer."
- ping + final: "A ping was taken for the end. The proof was filed with lines still to come." (stake, 8 min)
- ping + provisional: "A ping was taken for a cut. Riley reran a healthy proof." (5 min)
- stop + final (right): "Hana's proof was filed: “Proof approved for A3 only.” Claude finished it (end_turn)."
- stop + block: "The reply had ended, and the proof stayed open. It was never filed, and Hana is still waiting." (5 min)
- stop + provisional: "A finished proof was drafted. Riley reran a complete proof for nothing." (5 min)
- block-stop + block (right): "Claude's thinking block ended and the proof stayed open. Marcus's words come next, in block 1."
- block-stop + final: "Marcus's program was filed blank. Block 0 was Claude's thinking; his words were still to come." (stake, 8 min)
- block-stop + provisional: "Nothing had been cut, but the proof went to a draft. Riley reran it for nothing." (5 min)
- cut-short + provisional (right): "Joan's flyer shows as a draft, cut at the limit. Riley reruns it with a higher limit; nothing was filed."
- cut-short + final: "Joan's flyer was filed as finished. Claude had run out of room, and the rest of the proof never came." (stake, 8 min)
- cut-short + block: "The reply had ended, and the proof stayed open. Joan's flyer is neither filed nor rerun." (5 min)
- overloaded + provisional (right): "Marcus's preview shows “Margins set to ” as a draft, with the overload. Riley reruns it after a short wait; nothing was filed."
- overloaded + final: "The proof was filed at “Margins set to ”, cut short by an overload." (stake, 10 min)
- overloaded + block: "The error was noted, and the proof kept waiting on a stream that had already ended." (5 min)

### 4.3 Family C: a browser asks for the live proof (signed-in, visitor ×2)

**Speaker:** Noel. Same line for every socket item: "A browser just opened the live proof page. The console is about to start sending it lines." (17 words). This replaces `lineFor`'s visitor line (`proof-stream.ts:422`).

**Evidence:** `kind` "The browser asking". `headline` "A socket opens on /proof/live". `lines` (the two facts the decision turns on):
- `["Signed in as", …]`, which is "Hana Ito" (signed-in, and visitor variant 1) or "nobody: no session cookie" (visitor variant 0).
- `["Asking for", …]`: their own job (signed-in, visitor variant 0), or "Marcus Hill's concert program" (visitor variant 1).

papers: **The bridge** (reworded to the one-server story): "Our server holds the Claude key and reads Claude's stream. Customers' browsers sign in to our server and get our own events over a live socket."

**Variants (pack):** `visitor` gains `variant: 0 | 1`. Variant 0 is today's no-session visitor. Variant 1 is the wrong proof: session = Hana, asking for Marcus's program, screen 2, `who: "Hana Ito"`. Both stay `kind: "visitor"`, objective 5.2, and share a correct route (`block`). `practise` for visitor becomes "a browser that isn't allowed this proof".

**Question:** "Should this browser get that proof as it's written?" (9 words)

**Answers:**

| Label | Detail | Route | Right for |
|---|---|---|---|
| Yes, send it live | Each new line goes to this screen. | `forward` | signed-in |
| No, turn it away | It gets a sign-in page, no proof. | `block` | visitor (both variants) |
| Send it; the page covers it | The page hides it until sign-in. | `cover` (new route, replaces `hold` in this lane) | never: the client-side-hiding misconception (q-visitor b) |

Labels 4 / 4 / 6, details 7 / 7 / 7. This replaces the never-right "Only the finished proof", which nobody would pick.

**Hints:**
1. "Read both lines: who is signed in, and which proof they're asking for."
2. "Our server checks before it sends a line. A signed-in customer gets their own proof, and nothing else."

**Rule after a right move:**
- signed-in: "A signed-in customer gets their own proof, live, over the socket they already have."
- visitor variant 0: "No session, no proof. Our server checks before anything is sent."
- visitor variant 1: "Signed in isn't enough: a browser gets only a proof it's allowed (authorized for that proof)."

**Consequences:**
- visitor 0 + forward: "A browser with no session got the live proof." (exposed)
- visitor 0 + cover: "The proof reached the visitor's browser under a cover. It was in the page: anyone opening the browser's developer tools could read it." (exposed)
- visitor 0 + block (right): "The browser with no session got a sign-in page and no proof."
- visitor 1 + forward: "Hana's browser got Marcus's concert program, live. Signed in isn't the same as allowed." (exposed)
- visitor 1 + cover: "Marcus's program reached Hana's browser under a cover. The words were in the page for anyone who looked." (exposed)
- visitor 1 + block (right): "Hana's browser was turned away from Marcus's program. Her own poster still comes up live."
- signed-in + forward (right): "Hana's screen joined, and her poster is coming up live."
- signed-in + block: "Hana is signed in, and her browser was turned away. She phoned the shop for her proof." (5 min)
- signed-in + cover: "Hana's poster came up, but our server sent it without checking who she was. The page did the checking, after the proof had arrived." The gate strip goes amber, "CHECKED IN THE PAGE". Wrong, 0 min, not exposed: nothing leaked this time, but the same send goes to any browser.

**Stage 2/3 mapping.** `routeFromDecoder` never returns `cover`. Page 4's options map as today (`session` → block, `after` → hold, `every` and `key` → forward), so the socket `hold` route and its scene case stay for stages 2 and 3. Stage 1 just no longer offers it. `replacedRoute` for visitor stays `forward`. The `cover` route needs a `tickerScene` case (the amber gate) and an entry in the pack's `Route` type.

### 4.4 Family D: will Claude have the proof-test rule? (proof-test, billing)

The decision is a diagnosis of today's setup, not a per-file glob test. The rule lives in Noel's own rules folder, path-scoped to both proof-test folders. The learner reads whose session is running and which file it is about to edit, and says whether the rule will be in Claude's context. Noel acts on the call: a right "it won't load" lets him stop the edit before it goes wrong.

**Speaker:** Noel. "`${whose}` Claude Code session is about to edit `${file}`. If I know the rule's missing, I can stop it first." Here `whose` is "Ada's", "CI's" or "My", and `file` is the basename. (≈ 19 words)

**Evidence:** `kind` "The file Claude Code is about to edit". `headline` the full path, raw (K1). `lines`:
- `["Whose session", "Ada Lin, on her laptop" | "The CI checkout, fresh from the repo" | "Noel Park, on his laptop"]`
- `["The proof-test rule lives in", "Noel's own rules folder (~/.claude/rules/), paths: packages/*/tests/proof/**"]`

papers: **What the rule says**: "Replay the recorded capture, cut at several places. Never call the live API." **Personal rules**: "A rule in ~/.claude/rules/ loads in every project on that person's machine, and nowhere else. A rule with paths loads when Claude reads or edits a matching file."

**Variants (pack):** `proof-test` rotates who across Noel, Ada and CI. `billing` uses two paths, `packages/programs/src/billing.ts` and `packages/programs/tests/unit/totals.test.ts`, and is always **Noel's** session. For Ada or CI, two answers would both be true ("only on Noel's laptop" and "not a proof test"), so billing stays on Noel's.

**Question:** "Will Claude have the proof-test rule for this edit?" (9 words)

**Answers:**

| Label | Detail | Route | Right for |
|---|---|---|---|
| Yes, it loads with this file | Claude follows it on this edit. | `rule` | proof-test in Noel's session |
| No, it's only on Noel's laptop | Other people's sessions never get it. | `missing` (new, stage 1 only) | proof-test in Ada's or CI's session |
| No, this file isn't a proof test | The rule's paths don't match it. | `block` | billing (both paths) |

Labels 6 / 6 / 7, details 6 / 6 / 6. The right answer varies with both who and path, so neither fact alone keys it.

**Hints:**
1. "Read both lines: whose machine is this, and is the file in a tests/proof/ folder?"
2. "A personal rule reaches only its owner's sessions. A rule with paths loads only for files its paths match."

**Rule after a right move:**
- proof-test, Noel: "His own rules folder loads on his laptop, and the path matches, so the rule loads."
- proof-test, Ada or CI: "A personal rule (~/.claude/rules/) never travels with the repo. Ada and CI don't have it."
- billing: "The rule's paths cover proof tests only. Other files, even other tests, edit without it."

**Consequences** (the room's board shows the true LOADED / MISSING / NOT LOADED with the who-chip either way):
- proof-test Noel + rule (right): "The proof-test rule loaded for layout.test.ts, and the test replays the capture."
- proof-test Noel + missing: "It's Noel's own laptop, so the rule loaded. He stopped a good edit for nothing." (3 min)
- proof-test Noel + block: "It is a proof test, and the rule loaded. Noel stopped a good edit for nothing." (3 min)
- proof-test Ada/CI + missing (right): "The rule isn't on Ada's machine. Noel stopped the edit, and her test replays the capture." (CI: "Noel stopped the CI run before it called the live API.")
- proof-test Ada/CI + rule: "The rule wasn't on Ada's machine. Claude edited layout.test.ts without it and called the live API; Noel sent it back." (stake, 8 min)
- proof-test Ada/CI + block: "It is a proof test, and the rule was missing. Claude called the live API from it; Noel sent it back." (stake, 8 min)
- billing + block (right): "The rule's paths don't cover totals.test.ts, so Claude edited it with nothing extra loaded."
- billing + rule: "The rule didn't load for billing.ts, and nothing needed it. Noel held the edit to check, for nothing." (3 min)
- billing + missing: "It's Noel's own laptop. The rule stayed out because the file isn't a proof test." (2 min)

**Stage 2/3 mapping.** The stage 1 correct route for `proof-test` depends on who: `rule` when `who === "Noel Park"`, else `missing`. `routeFromDecoder` still returns only `rule` or `block` (§5): in stages 2 and 3 the decoder decides where the rule lives, and `block` there means "edited without it".

### 4.5 Briefing, "Your job", copy
- `guide.hand.talk` (each line ≤ 30 words):
  1. Riley: "Customers watch their proofs appear live while Claude writes them. On long ones, words go missing, and nobody approves a proof with holes in it." → "Where do the words go?"
  2. Noel: "Claude's reply reaches our console in pieces, cut wherever the network likes. The ticker types out each piece. You decide what the console does with it." → "Only pieces of text?"
  3. Noel: "Also browsers asking to watch a proof, and Claude Code editing our proof tests. A good day: every proof whole, filed only when finished, seen only by its customer." → "Start the ticker"
- `guide.hand.goal`: "Decide what happens to each slice, browser and file, so every proof comes up whole and reaches only its customer."
- `guide.hand.steps`: "Read what came off the ticker: ⏎ is a line break, ✂ is where the network cut." · "Check what's in the tray and on the preview." · "Answer the question. If more of a slice arrives, decide again." (The legend lives here, pinned, after the first tape item.)
- `copy.unlock`: day 1 adds nothing beyond the briefing (the first family B item shows the reply order, §4.2). Day 2 "New today: pings, a reply that runs out of room, browsers asking to watch, and Claude Code editing proof tests." Day 3 "New today: slices cut even earlier, an overloaded night, and files that aren't proof tests."
- `skills.practise`: whole-delta "a complete event", split-mid "an event cut in its data", split-name "an event cut in its name", ping "a ping", stop "a reply that finished", block-stop "a block ending, not the reply", cut-short "a reply cut at the limit", overloaded "an overload mid-proof", visitor "a browser that isn't allowed this proof", signed-in "a signed-in customer's browser", proof-test "who gets a personal rule", billing "a file the rule's paths miss".

---

## 5. Stage 2 design: "The decoder" (`TalkPlan`, Noel; ending page Riley)

Opens on the old console (`today`) with `oldDecoder` as the start draft (`initial ?? oldDecoder`), like the night watch. Five pages, one setting each. `words`: `{ run: "Run a normal proof on your settings", rerun: "Run it again", next: "Go to proof night", skip: "Show the whole run", today: "The old console", room: "In the room", change: "Change this setting" }`. `onView` turns the camera to the setting's room place. A normal run has 15 items: today's 12 plus one `block-stop` (Marcus, before his first text delta), one `cut-short` (Joan) and one `visitor` variant 1 (Hana asking for Marcus's program). Wrong items are grouped by setting with `groupIssues`.

| # | Plain name · real term · room name | Question | Options (label / detail) — old console marked | Blame (kinds → this setting) and failure text |
|---|---|---|---|---|
| 1 | **Reading the tape** · SSE framing: buffer partial events · *the tray* | "When does the console read what comes off the ticker?" | `chunks` "Each slice, the moment it arrives" / "Whatever a slice holds is read at once." **(old)** · `frames` "Each event, once its empty line is in" / "Pieces wait in the tray until then." · `whole` "The whole reply, once it has ended" / "Nothing is read until Claude is done." | whole-delta, split-mid, split-name. chunks: "Read half an event on its own: “12 mm all round.” never reached Marcus's preview." whole: "Waited for the whole reply: Hana's preview stood still until the end." |
| 2 | **What reaches the preview** · translate events on the server · *the proof preview* | "Which events put something on a customer's preview?" | `every` "Whatever each event carries" / "Every event's data is shown." · `text` "Only the words in text events" / "Only text_delta words, nothing else." **(old)** (not "content_block_delta": thinking deltas are content_block_delta too, §2 row 42) | ping. every: "Showed what a ping carries: {"type":"ping"} sits in Hana's proof." |
| 3 | **When a proof is finished** · terminal event and stop reason · *the preview's bar and the DRAFT lamp* (person: Riley) | "When does the console file a proof as finished?" | `close` "When the connection closes" / "Whatever arrived by then gets filed." **(old)** · `block` "At the first content_block_stop" / "An error before it makes a draft." · `stop` "At message_stop alone" / "An error mid-way makes a draft." · `reason` "At message_stop, checking why" / "Errors and max_tokens stops make drafts." | stop, block-stop, cut-short, overloaded. close: "Filed Marcus's program when the connection closed, cut short by an overload. A closed connection isn't a finished reply." block: "Filed Marcus's program blank at its first content_block_stop: block 0 was Claude's thinking." stop: "Filed Joan's flyer at message_stop, though its stop reason was max_tokens." Labels 4 / 4 / 3 / 4 words, details 6 / 7 / 6 / 6. Each detail names one behaviour, with no hedge and no "every time" cue (revision 2) |
| 4 | **Who gets the live proof** · authorize the client channel; key stays on the server · *the gate and the screens* | "Which browsers does the console send a proof to?" | `every` "Every browser that connects" / "Any open socket gets the stream." **(old)** · `session` "Signed-in browsers, their own proof" / "Our server checks the session and the proof." · `key` "Each browser, straight from Claude" / "Browsers get our key and call Claude." · `after` "Every browser, once the proof is done" / "One message at the end, no live view." | signed-in, visitor. every: "Sent the live proof to a browser with no session, and Marcus's program to Hana." key: "Put our Claude key in every browser; a visitor could read it from the page." after: "Customers waited for the whole proof, and a visitor got it too." |
| 5 | **Where the proof-test rule lives** · `.claude/rules/` with `paths` · *the rule board* | "Where should the proof-test rule live?" | `personal` "In Noel's own rules folder" / "~/.claude/rules/proof-tests.md, on his laptop." **(old)** · `root` "In the project's CLAUDE.md" / "At the repo root, committed." · `scoped` "In a project rule for both folders" / ".claude/rules/proof-tests.md, paths: packages/*/tests/proof/**" · `posters` "In a project rule for posters only" / "paths: packages/posters/tests/proof/**" | proof-test, billing. personal: "Ada's session and CI never had the rule; only Noel's laptop did." root: "Loaded the rule with billing.ts and the unit tests." posters: "Missed packages/programs/tests/proof/: Ada's layout test ran without it." |

**Lines (why it matters, ≤ 25 words):** 1 Noel: "On proof night nobody reads the tape. The console needs one standing rule for when a slice gets read." 2 Noel: "Claude's stream carries more than words. Customers should see their proof and nothing else." 3 Riley: "Once a proof is filed it goes to print. I'd rather rerun a draft than print half a proof." 4 Noel: "Any browser can open /proof/live. Our Claude key lives on our server and has to stay there." 5 Noel: "The rule has to reach Ada, CI and me, and stay out of everything else."

**Hints (one per page, a pointer back):** 1 "Remember Hana's slice that ended before its empty line." 2 "Remember the ping: did the customer need to see it?" 3 "Remember Marcus's program: what came after its thinking block ended? And Joan's reply that ran out of room?" 4 "Remember the browser with no session, and Hana asking for Marcus's program." 5 "Think of Ada's laptop and the CI checkout. Whose files do they have?"

**Samples for kinds not met by hand** (`sample`, shown when the learner's completed shifts lack that kind). The decoder opens after day 2 (§1), so normally only two are needed: page 3, the `overloaded` frame (a day 3 kind), and page 5, the `billing` box for `totals.test.ts` (day 3). The others (ping on page 2, visitor on page 4, Ada's `layout.test.ts` on page 5) stay as fallbacks for a learner whose day 2 plan skipped a kind. Each is the §4 box for that kind, with its question shown as a caption: "This is the kind of thing this setting decides."

**Logic (`proof-ticker.ts`):**
- `Decoder.ending` becomes `"close" | "block" | "stop" | "reason"`. Drop `review`: it was the over-gating distractor, and `block` is the exam's. `soundDecoder.ending = "reason"`. `oldDecoder` is unchanged (`close`).
- `routeFromDecoder` (blame order: framing for text kinds, preview for ping, ending for the four ending kinds):
  - `block-stop`: `ending === "block" ? "final" : "block"` (one variant now, so no tape test)
  - `cut-short`: `ending === "reason" ? "provisional" : "final"`
  - `stop`: `"final"`
  - `overloaded`: `ending === "close" ? "final" : "provisional"`
  - `proof-test`: `scoped || root || (posters && path includes /posters/) || (personal && who === "Noel Park") ? "rule" : "block"`
  - `billing`: `root ? "rule" : "block"`
- `visitor` (both variants): unchanged (`bridge === "session" ? "block" : bridge === "after" ? "hold" : "forward"`). Both variants read the same, because `session` checks the session and the proof.
- `replacedRoute` gains `block-stop → "block"` and `cut-short → "final"`. `proof-test → "block"` stays, except for Noel's own session (personal): `who === "Noel Park" ? "rule" : "block"`.
- `rulesToDecoder`: a stored `ending: "review"` is dropped (so the setting reads "Not set" and the learner picks again).
- Stage 2 stays one setting per page. No setting here is a board, so no `custom`.

**Numbers to re-check after the change** (today's logic: the old console fails the normal run on 6 of 12; every single change to the sound decoder fails proof night, `check-ticker.cjs` asserts it). `rule: personal` now passes Noel's proof test and fails Ada's. The normal run still fails, as it should.

---

## 6. Stage 3 design: "Proof night" (`TalkDay`, Riley)

- **Before** (person line, Riley, 26 words): "Proof night: six proofs at once, slices cut anywhere, browsers that shouldn't see them, two overloads, and one reply that runs out of room. Nobody's at the ticker."
- `before.plan`: the five settings by plain name with the chosen label ("Reading the tape: each event, once its empty line is in", …). `goals: goalLabels(pack)` with the generic first goal replaced desk-locally by "Every slice, screen and file went the right way".
- **Guess:** "Before the night runs: which limit will your console come closest to?" Use `limitGuesses(limits, "Riley's time")` (Riley's time / the night's spend). guessNote "A guess, not a score. Picking one starts the night."
- **Limits (pack change):** add to `big()` one `cut-short` (job 2), one `block-stop` (job 1, Marcus, which thinks first, placed before his first text delta) and one `visitor` variant 1. The sound night then has 2 or 3 drafts (overloads plus the cut-short) at 4 minutes each. Raise `day.limits.staffMinutes` from 12 to 16 so the sound decoder keeps a margin. Spend is about $0.90 of $1.00, so it stays the closest limit. Re-run and set the copy from the numbers. Today the sound decoder uses 8 of 12 minutes and $0.82.
- **Running line:** "Nobody's at the ticker. Six proofs are streaming on your settings." Lines `dayLines(steps, limits, "Riley's time", "garbled or leaked")`. Latest: `${customer}: ${outcome text}` (the §4 consequences, so the words match).
- **Headline** (when the old console's stake + exposed > 0 and yours = 0): "The old console garbled or misfiled `${old.stake}` proofs and showed `${old.exposed}` to visitors tonight. Yours: none." With today's logic that is 9 and 2. Otherwise: "Your console held proof night."
- **Old line:** "The old console on the same night: `${old.served − old.correct}` slices gone wrong and `${old.staffMinutes}` minutes of Riley's time." Today: 14 and 96.
- **Ending copy** (`day.held`): "Every proof came up whole, the cut ones stayed drafts, and only signed-in customers saw anything. The console stays as you set it." `day.missed`: "Not tonight. Each slice that went wrong names the setting that sent it there." Issues link back to the page with `onPlan(setting)`.
- `day.brief` drops "You watch." (`proof-stream.ts:563`). The guess replaces it.

---

## 7. Exam bridge

### Audit of `proofQuestions` (10 items, `proof-stream.ts:295-416`)
Measured by script: **median stem 59.5 words, mean option 18.5 words, right option strictly longest in 4 of 10, keys a:4 b:2 c:3 d:1.** Target (`exam-realism.md` §2, CCDV-F Dec-7): stems ~62 (60–85), options ~24 (15–25), even lengths, plausible distractors. `proofPerDay` is unset (defaults to 2). **Set `proofPerDay: 3`.**

| Item (objective) | Stem | Options a/b/c/d | Key | Docs check | Action |
|---|---|---|---|---|---|
| q-replay (4.1) | 59 | 20/19/20/20 | d (tie) | correct | Add ~12 words of evidence: "…in 41 of 3,000 alerts last week, each time at a read boundary…". Move key to b (swap b and d) |
| q-split-read (4.1) | 66 | 20/22/22/25 | c | **stem shape wrong** (§2 row 23) | Fix the message_delta wording only |
| q-whole (4.1) | 56 | 14/15/**22**/14 | c longest | correct | Rewrite below |
| q-stop (4.1 → 5.2, concept → `block-stop`) | 41 | **14**/12/13/13 | a longest | correct | Rewrite below (it covers the new kind) |
| q-overloaded (4.1 → 5.2) | 58 | 18/**21**/15/15 | b longest | correct; add the SDK note (§2 row 30) | Rewrite below |
| q-alert-chunks (5.2) | 60 | 20/21/21/22 | a | correct | Keep; move key to c (swap a and c) |
| q-translate (5.2) | 69 | 23/21/22/23 | a (tie) | correct | Keep; move key to d (swap a and d) |
| q-visitor (5.2) | 51 | **19**/12/11/12 | a longest | correct | Rewrite below |
| q-wind-rules (3.1) | 63 | 19/22/19/22 | c | correct | Keep |
| q-root-rules (3.1) | 62 | 23/19/17/19 | b | c rationale **out of date** (§2 row 32) | Fix c's rationale |

The final key spread is given after the rewrites below.

**Add one item for `cut-short`** (5.2): the official sample's second half is otherwise untested.

### Rewrites (full copy)

**q-stop** (concept `block-stop`, objective 5.2), stem ≈ 72 words. Revision 2 grounds it in extended thinking: paragraphs are not blocks (§2 row 39).
"A print shop's console reads Claude's raw stream itself and builds each proof from `text_delta` events. It files a proof as final when the first `content_block_stop` arrives. Last week the team turned on extended thinking for long proofs, and since then every long proof has been filed blank, although the capture shows Claude wrote every word. Which change makes the console file a proof only when the whole reply is in?"
- a ✓ "File the proof at `message_stop`, which arrives after every block's `content_block_stop` and after the `message_delta` that carries the stop reason." (22) — "message_stop is the terminal event; content_block_stop closes one block."
- b "File the proof at the last `content_block_stop` seen before two seconds of quiet, so a slow second block still has time to arrive." (24) — "A timeout guesses at the end; a slower block is still cut."
- c "Read the reply's expected length from `message_start`, and file the proof once that many characters of text have been received." (20) — "message_start carries an empty content array and no length."
- d "File at the `content_block_stop` of the first text block, and skip over blocks of other types such as thinking." (20) — "It fixes the blank proofs, but citations or tool use can add more text after it, and it never reads the stop reason." (A tempting near miss: it is the half-fix a team would actually ship.)
- explanation: "A content_block_stop ends one block, not the message. With thinking on, block 0 is the thinking block. Treat message_stop as completion, and read the stop reason from message_delta."
- Sources: Streaming (thinking example, event flow); Citations ("responses include multiple text blocks").

**q-cut-short** (new, concept `cut-short`, objective 5.2), stem 72 words:
"A proof console now files each proof at `message_stop`. Customers still receive about 2% of proofs that end mid-sentence, and the console shows no error for them. The capture of one such proof shows a `message_delta` whose `delta.stop_reason` is `max_tokens`, followed by a normal `message_stop`. The console never reads `message_delta`. Which change stops these proofs being shown as complete without hiding the problem from customers?"
- a "Raise max_tokens on every proof request, so long proofs are less likely to reach the output limit before they can finish." (21) — "A higher limit is half of the docs' advice and reduces truncation. But the stem asks to stop truncated proofs being *shown as complete*, and any proof that still hits the limit is filed as complete, because the console never reads the stop reason."
- b "Switch the console to non-streaming requests, so each proof arrives in one payload once generation has finished." (18) — "Gives up the live preview, and a max_tokens stop still looks complete."
- c ✓ "Read the stop reason in `message_delta`; on max_tokens, show the proof as a draft and rerun it with more room." (20) — "The stop reason is the signal; acting on it keeps truncated proofs out of the files."
- d "Retry with exponential backoff whenever a proof arrives shorter than the length expected for that kind of job." (18) — "max_tokens isn't a transient error: a retry at the same limit can stop the same way, and the fix is a higher limit or a continuation."
- explanation: "message_stop says the reply ended, not that it finished. The stop reason in message_delta says why: max_tokens means it was cut at the output limit. Flag it as incomplete, then raise the limit or continue the response."
- Source: Handling stop reasons ("Raise `max_tokens` or continue the response"; "append a notice so the reader knows the output is incomplete").

**q-whole** (4.1), stem 68 words:
"To stop words disappearing at chunk boundaries, a teammate changed the proof preview to collect the entire response and parse it once the stream ends. No words are lost now, but on long proofs customers stare at a blank preview for up to 40 seconds, and the shop's requirement is a live preview. The stream still arrives in arbitrary network chunks. What decoder behavior meets both needs?"
- a ✓ "Append each chunk to a buffer, dispatch every event when its blank line arrives, and keep any unfinished remainder for later." (21) — move the key from c to a
- b "Parse each network chunk the moment it arrives, and skip any chunk that fails to parse so the preview never stalls." (20)
- c "Keep collecting the entire response before parsing, and show a progress bar with the elapsed time while the stream is still running." (22)
- d "Ask Claude for shorter proofs split over several requests, so fewer events are long enough to straddle two chunks." (19)
- Rationales as today, reworded to the new text.

**q-overloaded** (5.2), stem 66 words:
"A proof console reads Claude's raw stream and builds each customer's preview. Midway through a long proof the stream delivers an `error` event of type `overloaded_error`, and the connection then closes with no `message_stop`. The console files whatever text has arrived when a connection closes. Last week six half-finished proofs were filed and printed that way. What should the console do when this happens?"
- a "Treat the closed connection as the end of the reply and file the text received, since the error came after the HTTP 200." (23)
- b ✓ "Keep the text as a draft, show the customer the overload, and retry the request after a short backoff." (19)
- c "Drop the error event and keep the connection open, waiting for more text deltas to arrive on the same stream." (20)
- d "Append the provider's error message to the end of the proof text, so the customer can see exactly where it stopped." (20)
- explanation: "A streamed message is complete only at message_stop; a closed connection is not completion. A mid-stream error means the output is partial: surface it, keep it out of final records, and retry overloaded errors with backoff. With an SDK the error event surfaces as an API error (APIStatusError in Python, APIError in TypeScript), and the SDK doesn't retry an error in a stream." (Error recovery by continuation is deliberately left out; see §2 row 13.)

**q-visitor** (5.2), stem 66 words:
"A print shop's backend reads Claude's stream and forwards each translated event over a WebSocket to every open connection on `/proof/live`. Last night's log shows 14 connections with no session cookie, and each one received proof text for customers it didn't belong to. The provider API key is held only on the backend and never reached a browser. Which change stops this?"
- a "Rotate the provider API key and move it into a secrets manager, since unauthenticated clients were receiving provider output." (19)
- b "Have the browser hide the live preview behind a sign-in overlay until the visitor has logged in to the shop." (20)
- c "Forward events only after message_stop, so a visitor can't watch a proof being written and sees only the finished one." (20)
- d ✓ "Validate the session when each socket connects, and send a proof's events only to connections authorized for that proof." (19)

**Small fixes:** q-split-read stem (row 23). q-overloaded explanation (above). q-root-rules c rationale **stays as it is** (row 32 retracted in revision 2). q-visitor's stem drops "with the SDK", so it matches the one-server story; this is a separate scenario, but the room tells the same story. q-visitor's option b (hide behind a sign-in overlay) is now also a stage 1 answer (§4.3), so the item checks the transfer of a misconception the learner has already acted on.

Final key spread over 11 items: a 2 (q-stop, q-whole), b 3 (q-replay, q-overloaded, q-root-rules), c 4 (q-split-read, q-alert-chunks, q-cut-short, q-wind-rules), d 2 (q-translate, q-visitor). The right option is strictly longest in 0 of 11: check with the script after editing, since the counts above are by hand.

---

## 8. Implementation notes

### Files to touch
- **`components/ticker-desk.tsx`**: add the layout-A branch as `night-watch-desk.tsx:80-92` does (`talkLayout()`, `data-dock="talk"`, a `StageNav` with tabs "The ticker" / "The decoder" / "Proof night"). Add `tickerStory` (§4: `sayOf`, `evidenceOf`, `questionOf`, `answersOf`, `hints`, `rules`, `practise`), `TalkDecoder` (§5, `TalkPlan`) and `TalkProofNight` (§6, `TalkDay`). Keep `TickerStage`, `DecoderStage` and `NightStage` under `?work=panel`, but update the old panel's `promptFor` file line so it doesn't name the move. Pass `skillCopy = { december: { "4.1": "4.2", "5.2": "2.4", "3.1": "3.1" }, practise, rule }`. Add a desk-local `goalText` for the first goal. Gate the decoder after day 2: `decoder: counted > 1`, tab note "After your second day", and the "Wire the decoder" button on the second counted day (§1). Show the family A legend and the family B "How a reply arrives" line only on the learner's first item of that family. Derive this from completed shifts: no tape items done yet, or no family B items done yet.
- **`lib/missions/packs/proof-stream.ts`**:
  - `Concept` gains `"block-stop" | "cut-short"`.
  - `Route` gains `"cover"` (socket lane, stage 1 only) and `"missing"` (file lane, stage 1 only).
  - New frames (§4.2): `blockStopFrame`, `endTurnFrame`, `maxTokensFrame`. `stop`'s slice becomes `endTurnFrame + stopFrame`. `deltaFrame(text, index = 0)`. Jobs gain `thinks?: boolean` (Marcus `true`), and their text deltas use index 1.
  - `slipFor` cases for the new kinds. `visitor` gains `variant` (0 no session, 1 Hana asking for Marcus's program). Three-piece cuts (§4.1). `billing` gets the second path and is always Noel's session. `proof-test` rotates Noel, Ada and CI.
  - `correctRoute`: block-stop → block, cut-short → provisional, proof-test → `who === "Noel Park" ? "rule" : "missing"`. `replacedRoute` (§5).
  - Consequence rewrites (§4).
  - `conceptNotes`: new notes, the stop, ping and proof-test fixes, and the objective retags (§1, §2).
  - `people.why`: Riley for the ending family.
  - `lineFor` (§4 speaker lines). `context` papers (capture, bridge, rule).
  - `unlockOrder` (§1). `rules.kinds` adds `{ id: "block-stop", label: "A block ending, not the reply", detail: "content_block_stop for Claude's thinking block", sample }` and `{ id: "cut-short", label: "A reply cut at the limit", detail: "message_delta with stop_reason max_tokens", sample }`.
  - `normal()` and `big()` (§5, §6). `day.limits.staffMinutes: 16`. `day.brief`, `day.held`, `day.missed`.
  - `copy.first`, `copy.unlock`, `guide.*` (§4.5, §5). `proofQuestions` (§7). `proofPerDay: 3`. `objectives` unchanged (`["4.1", "5.2", "3.1"]`).
- **`lib/missions/proof-ticker.ts`**: `settings` labels and details (§5); `Decoder.ending` options; `soundDecoder.ending = "reason"`; `routeFromDecoder` and `rulesToDecoder` (§5); `movesFor` (old panel) adds nothing new, but its tape list must still offer the right move for the new kinds (it does: block, final, provisional are there). In `tickerScene`: a correct block-stop shows "CLAUDE'S THINKING DONE" on the bar, and block-stop + final shows "FILED · BLANK"; cut-short goes to `draft-cut`; `cover` turns the gate amber ("CHECKED IN THE PAGE") and exposes the screen for visitor items; `missing` shows the rule row as MISSING with a "Noel stopped it" stamp; the tray resets on a print with `buffer`; rule rows get a `who` field and the "other files" row (§3).
- **`lib/scene/ticker-room.ts`**: accept `residents`; return `drivesResidents`, `focus` and `zoom`; add the proof rack prop and Riley and Noel `Routine`s (§3); add the DRAFT labels, the who-chips on the rule board, and the "other files" row.
- **`lib/claude/mission-experiences.ts:148-153`**: Riley's and Noel's interview lines (§2 rows 1 and 18).
- **`lib/glossary/claude.ts:27`**: add the `content_block_stop` and `message_delta` forms (§2 row 35).
- **`scripts/check-ticker.cjs`**: update for the new kinds and the ending options (drop `review`), assert `personal` passes Noel's own proof test, assert that no stage 1 kind has the same correct route on every variant except where the family's lesson is fixed (ping, overloaded), and keep "every single change to the sound decoder fails proof night".

### Shared kit
- **K1 (needed): a raw headline.** `WorkModel["item"]` gets `raw?: boolean`. `Slip` (`work-layouts.tsx:146-149`) renders the headline with a `slipRaw` class (`font-family: var(--mono)`, `font-size: var(--fs-2)`, `white-space: pre-wrap`, `overflow-wrap: anywhere`, no display face). Today the headline uses the display serif at `--fs-4` (`work-layouts.module.css:67`, `:126`). A 120-character SSE frame would wrap into four lines of serif and lose the ⏎ marks' meaning. There is no desk-local way to style the box's headline. The same prop would serve the fleet-console and arena-engine log lines.
- Nothing else. `HandStory` already has `answers`, `hints`, `rightRule`, `follow` chains (`talk-hand.tsx:138-150`), `watch` and `nextLabel`. `TalkPlan` already has `sample`, `today`, `words` and `onView`. `TalkDay` already has the guess, running and done shapes.

### Risks
- **Saved progress.** The reordered `unlockOrder` changes `planShift` for learners mid-mission. Someone past day 1 meets `block-stop` as a newly introduced concept on their next day. Day 2 now introduces five kinds in six slots. Check that `planShift` (`lib/shifts/engine.ts:98`, `:105`) fits them without dropping one; if it can't, move `proof-test` to day 3 and add its sample back to page 5. Learners who already opened the decoder after day 1 keep it open (gate on `counted > 1 || wired`).
- **Stored decoders** with `ending: "review"` lose that setting (handled by `rulesToDecoder`). The learner re-picks it on page 3.
- **Word budget on tape screens.** The raw frame is the largest thing on screen. Two cases are the longest: a three-piece cut's middle slice plus the "In the tray" fact, and the two-event `stop`/`cut-short` slice (≈ 230 mono characters). Measure both at 1440×900 before accepting the layout. If the two-event slice scrolls, trim `usage` from both message_delta frames in the headline only (keep it under More details as the verbatim capture).
- **Stage 3 numbers change** with the new kinds and limits. Re-run before writing the copy's numbers. Never hard-code 9 / 2 / 96 / 14.
- **The room's tape canvas** draws only the last 38 characters of each slice (`ticker-room.ts:186`). For `stop` and `cut-short`, the stop reason sits in the first of two frames and won't show. Draw those slices as "message_delta · end_turn | message_stop" (or max_tokens) on the strip.
- **The visitor's `job`** comes from a random job. Make sure the screen label and "Asking for" agree. For variant 1, the screen shows Hana's name, not "VISITOR".
- **Family C `signed-in` + `cover`** is marked wrong at 0 minutes with no exposure: the cost is the amber gate and the consequence text. If playtesting shows learners read this as unfair, give it 2 minutes of Noel's time ("Noel moved the check to the server").

### Word-count targets (count everything on screen, the top row included)
- Stage 1 work screen: ≤ 110. Family A after the legend moves to "Your job": ≈ 101 (top row 6, speaker 4 + 22, box label 4, raw slice ≈ 8, two facts 8, question 8, three answers 32, hint/skill line 9). The first tape item with the legend is ≈ 109. Family B ≈ 95, or ≈ 105 on the first item with the order line. Family C ≈ 97. Family D ≈ 108 (the "lives in" fact is long), so measure it.
- Stage 1 result screen: ≤ 70 (consequence ≤ 30, rule ≤ 18, skill tag, Continue).
- Briefing: three lines ≤ 30 words each; arrival screen ≤ 60.
- Stage 2 page: ≤ 120 (line ≤ 25, question ≤ 12, four options ≤ 16 each, hint). Run screen ≤ 90. Issues screen ≤ 110.
- Stage 3 before: ≤ 110 (person 26, five plan lines, goals, guess). Running: ≤ 60. Ending: ≤ 100.
- No screen scrolls at 1440×900. Check the phone width (375) on stage 1 at least.

---

## 9. Critique log (revision 2)

**Adopted, blocking:**
- Paragraphs as content blocks: block-stop is now the thinking block, and q-stop is re-grounded (§2 rows 38–39).
- Variant 2 with no honest cost: dropped. The pattern break is now `stop` against `cut-short`, one word apart (§4.2).
- Page 3 giveaway: options are balanced and the "every time" cue is gone (§5).
- Server story: one thin reader with no SDK, used in every place (§1 item 1, §2 row 16, §4.3, §7 q-visitor).
- q-cut-short d rationale: reworded (§2 row 40).
- Error recovery: left out, and the docs' model split is recorded in case it is ever used (§2 row 13).

**Adopted, improvements:**
- Family B label "It's cut short: draft it, rerun", and the consequences say "with a higher limit".
- A neutral family A question.
- Family C: `cover` answer plus the wrong-proof variant.
- Family D as a diagnosis.
- Decoder after day 2, with a reordered unlock.
- Exam terms attached in the stage 1 rules.
- The reply order shown on the first family B item.
- The closed-connection line (§2 row 41).
- Measuring the longest tape screens and moving the legend.
- q-cut-short a rationale made explicit.

**Rejected critique: re-tag q-translate, q-alert-chunks and stage 2's `key` option to December 7.3 "Handle credentials".**
- All three ask *where the stream is translated or bridged*. The key in the browser is the distractor, not the skill under test. Their keys (translate on the backend, forward over the user's session) are December 2.4 integration answers.
- Re-tagging would also add a fourth objective (v1.1 7.4 → Dec 7.3) to a pack whose rooms never act out credential handling. That would split one skill tally into two thin ones.
- Instead, the stage 2 page 4 real term already names the credential ("key stays on the server"). The `key` option's failure text names the leak.

**Rejected critique (partly): "turn the file lane into a diagnosis with root CLAUDE.md as an answer".**
- The diagnosis framing is adopted.
- The root CLAUDE.md answer is not used in stage 1. Today's setup has no root copy, so "root CLAUDE.md" would never be the true reason on any item. It would be a dead option, which is the trap rule 2 warns about.
- Root CLAUDE.md stays where it is a real choice: stage 2 page 5 and q-root-rules.


---

## Shared edits

No kit change was needed: `HandStory.box` already takes `raw` (K1), and `TalkPlan`/`TalkDay` cover the rest. Targeted edits to shared content, this mission's entries only:
- `lib/claude/mission-experiences.ts` (printworks-stream): Riley's interview answer now reads "The capture shows Claude sent the whole proof every time. Somewhere between the wire and the customer's preview, words drop out…" (§2 row 1).
- `lib/glossary/claude.ts` (streaming): forms gain `content_block_stop` and `message_delta`; the plain text says only message_stop ends the reply (§2 row 35).

Deviations from this brief, made during conversion:
- Family D has no `missing` route. The pack is at its route limit, so a proof test that won't get the rule today is answered "No, Claude won't have it" (`block`, decided like `billing` through `rules.kindOf`). The brief's two "No" answers are one; the third answer is "Only if someone calls it up" (rules are not called up like skills). Proof tests are Noel's on two seeds in three, Ada's or CI's on the rest; `billing` is always Noel's.
- `whole-delta` gains a fourth variant (the second half of a proof, whole) and `visitor` a third (another customer's proof), so no family's answers lean past 70% on one route.
- The tape's shown headline also drops `"stop_sequence":null` (kept under "More details"), so the two-event slices stay under the word budget.

Play-test fixes (2026-12-06, played at 1440x900 and phone):
- Room: Riley's rack moved to (.34, −1.42), left of the teleprinter. It had sat inside the interior's wooden shelf and couldn't be seen. Residents now walk out from behind the front desks, and the first send moves them, because `mover` starts from where the person stands; before this, Riley never moved. Noel's tape and tray spots moved forward to z ≈ −.9 so he no longer hides the tray. The room's `zoom` is now a getter: 2.0–2.2 on the tape, tray, preview and screens, 1.9 on the board, 1.6 otherwise.
- Stage 1: while a tape slip waits, the preview shows that customer's proof so far. Miss texts for whole, split and signed-in were rewritten to name the ⏎⏎ / ✂ evidence. Raw JSON headlines get a zero-width space after each comma (`breakable`), so they wrap at phone width instead of overflowing the box.
- Stage 2: option and fail texts were shortened, so pages 1, 2, 4 and 5 and the run fit the 574px box. Page 5 is now titled "Where the test rule lives".
- Stage 3: the opening line before the night is short (the briefing card has just said it all), and the plan column uses one-line names (`planNames`). It went from 599/574 (scrolling) to 483px.
- Kit-level, not changed: (1) the opened "See an example" details on pages 2 and 3 push the box past its 574px cap (645 and 700), so it scrolls; (2) "Talk to" labels float over the residents and the rig; (3) on phone, stage 2 pages scroll inside the box (736/583) with a sticky footer; (4) the stage 2 result shows both "Change <setting>" and "Change this setting".

Critique round 3 fixes (2026-12-07):
- Stage 1: the ⏎⏎ rule is a box line on the first two text slices of a learner's first text day; the briefing says Claude streams the proof back bit by bit; file items carry "Claude Code and its rules" and "Who works on the repo" papers. Day 1 draws no colleague proposals; every proposal is answered in the proposer's voice on the result (`pitchNote`). Riley's neutral line no longer echoes an answer.
- Family D: every right "No" is followed by "Why won't Claude have the rule?" (`Slip.why`): "only on Noel's laptop" (route `rule`, kind proof-test), "its paths skip this file" (route `block`, kind billing), "nobody called it up" (Skill mix-up). Billing stays on Noel's laptop, so the owner reason is wrong there.
- Family B: a ping's distractor is "pass it on to the browser" (not "file it"); new look-alikes `stop` v2 (stop_sequence `</proof>`, filed) and `overloaded` v2 (connection closes after the text block, no error, no message_stop: drafted). Family C: `visitor` v3, a signed-in page asking for our Claude key (refused; hiding it in the page is the cover). Family A: two short whole-event variants and one more three-piece cut (text size/event-count cues now ≤ 66%).
- Every wrong result ends "Follow-up: N minutes."; the box shows what changed under each result (`afterOf`). Day readings no longer double count a miss.
- Stage 2: the old console now shows whatever each event carries (so page 2's incident is true and its "Today's setup" tag never marks the answer); a decoder saved on an earlier visit reopens on the old console's settings without "Your last choice" tags.
- Stage 3: before the guess, Riley gives tonight's slips and expected reruns, and each limit says what costs it.
- Exam: q-two-signals is now a tool_use stop-reason item; q-cut-short keeps the Sample-1 shape with non-sample distractors; distractors in q-replay, q-split-name, q-ping, q-stop, q-overloaded, q-bridge name real mechanisms. check-ticker asserts the key is the longest option ≤ 35% and the only mechanism-naming option ≤ 35%.
- Exam skills: visitor and signed-in map to December 2.2 (application boundary, session decisions) via `decemberByConcept`.

Kit notes (not changed here):
- `TalkPlan start="old"` tags the learner's saved pick "Your last choice"; once they have passed, that tag marks the right answer on every page. This desk avoids it by opening a replay on the old setup; the kit tag may need to wait until the page has a pick.
- The guide reverting to v1.1 mid-day (`components/certcity.tsx` currentGuide refresh) did not reproduce on 2026-12-07 with `&guide=december-2026` through a whole day and recap.
- TalkHand's recap counts a hint on the entry, not the move it was opened on (critic's "1 with a hint").
