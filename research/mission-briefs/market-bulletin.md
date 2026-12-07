# Conversion brief: market-bulletin ("Publish the vendor bulletin")

Pack `lib/missions/packs/market-bulletin.ts` · mission id `market-bulletin` · track associate-foundations (CCAO-F) · scene shape `editions` · desk `components/editions-desk.tsx` · logic `lib/missions/bulletin-request.ts` (checked by `scripts/check-bulletin.cjs`) · room `lib/scene/editions-room.ts` (registered as `editions: keyed<EditionsScene>("editions", buildEditionsRoom)` in `lib/scene/mission-rooms.ts:89`; the room kind is `market`, so the residents are Inez Vega at (−1.37, −.47) and Marta Singh at (2.45, .13), per the header of `editions-room.ts` and `lib/claude/mission-experiences.ts:99-105`). Local URL (not opened): `/?pathway=associate-foundations&mission=market-bulletin`.

Prepared 2026-11-29 from a read of the files above, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/exam-realism.md`, `research/cutting-table-evaluation.md` and the sibling briefs. Nothing was checked in the browser. **Revision 2 (same day)** answers a critic's review: every blocking point and fact dispute is fixed below, and the few points not taken are listed in §9 with reasons.

The stage 2 and 3 numbers come from running the pack's own `playCard` in Node. For revision 2 the proposed model (the new `late-signed` kind, the `redo` route, the new `one-pass` routing, the 24-minute tray limit and the new day plans, §8) was applied to a **copy of `lib/` in the session scratchpad**, never to the repo. `scripts/check-bulletin.cjs` was then run against that copy, and every assertion passes: the sound card holds the day, the old card fails it, all 15 single changes fail, and typed times pass Friday but fail the holiday. The docs were read on platform.claude.com and support.claude.com on 2026-11-29.

---

## 1. Value verdict: **ok** (strong once converted)

### What it trains

CCAO-F has a December 7, 2026 guide (`lib/claude/december-blueprints.ts:15-24`), so the desk needs a crosswalk in `SkillCopy.december`. Without one, `skillKit` (`components/missions/pack-skills.ts`) shows v1.1 codes and drops the lesson links for this dated track.

| Pack code (guide before Dec 7) | v1.1 objective name (`blueprints.ts:66-72`) | December 7 code | December objective name | What trains it |
|---|---|---|---|---|
| 1.1 | Write task-specific prompts | **1.1** | Construct a task prompt | `missing-field` |
| 1.2 | Break complex work into steps | **1.2** | Decompose and sequence work | `one-pass`, `signed-form` |
| 1.3 (new, see change 2) | Improve prompts through iteration | **1.3** | Diagnose and revise prompts | `late-signed` (new kind) and the whole of family D: is the fault in the request, in this draft, or nowhere a redo would reach? |
| 2.1 | Check accuracy and completeness | **2.1** | Evaluate output fitness | `signed-line` |
| 2.3 (proposed, see change 1) | Verify claims against sources | **2.2** | Detect and verify unsupported content | `old-line` (today tagged 2.1) |
| 2.5 | Adapt outputs for an audience | **2.4** | Adapt output and select formats | `dock-note`, `vendor-draft` (choosing what each reader gets; see the note under the table) |
| 4.4 | Integrate Claude into existing work | **4.2** | Delegate and redesign steps ("AI-executed, human-reviewed, or human-retained … any irreversible or high-stakes step running without human review is over-delegation", repo lesson `lib/claude/lessons/associate-foundations.ts:469-475`) | `unsigned-form`, `no-destination` |
| 5.4 (exam item only) | Keep configurations and knowledge current | **5.4** | Diagnose configuration degradation | `q-project` (§7): the real-life version of the old-line problem, a stale file in a Project's knowledge |

Crosswalk to pass: `december: { "1.1": "1.1", "1.2": "1.2", "1.3": "1.3", "2.1": "2.1", "2.3": "2.2", "2.5": "2.4", "4.4": "4.2", "5.4": "5.4" }`.

**Watch the 4.4 trap.** December 4.4 also exists, but it is "Communicate capability and oversight", a different skill. With an identity map, "4.4" would link the learner to the wrong lesson. The mapping to 4.2 rests on the repo's December lessons, which cite the Dec-7 guide. The PDF itself was not machine-read in this session.

**On 2.4.** In family C the learner chooses which board a finished section goes on. That is choosing what each reader gets, which is part of adapting output, but it is not rewriting the words. The stage 2 `staff` slot ("Staff get the same times and changes, plus the Dock B procedure") and the two exam items (`q-dock`, `q-two-audiences`) carry the rewriting half. So the rule lines say "choosing what each reader gets", not "adapting the output" (§4 C).

**Placement overlap.** `lib/claude/curriculum/city-guide.ts:12` places December 1.1, 1.2 and 2.4 at this mission. 1.3 sits at `school-notice-pilot`, 5.4 at `library-activity-kit`, and 2.1, 2.2 and 4.2 at `enrollment-replies` and `community-policy`. Placements look like one mission per lesson, so leave that file alone and flag the overlap to its owner. The mission still trains those codes, and the skill strip should show them.

Weight: December domain 1 is 15% of the exam, domain 2 is 20% and domain 4 is 18%. This is the associate track's core material: prompting, checking and keeping a person in the loop.

### What a learner gets that a practice question can't give
- **"Fix the request", "fix this draft" and "just redo it" are three different answers, and each is right somewhere.** In family D the learner meets drafts whose fault lives in the request (next week's comes out the same), and one whose fault doesn't (a form Inez signed after Claude drafted). The "redo" reflex is wrong both ways: the same request brings the same gap back, and redoing everything for one line costs Inez a full re-check. Exam items (q-fields d, q-outbox b, the new q-diagnose) test exactly this split.
- **Two audiences shown as two boards and two crowds.** On Holiday Monday a Dock B line on the VENDORS board sends vendors onto the employees' dock, and a STAFF board without it leaves crates outside. "Give each reader what they act on, keep the facts the same" becomes something they watch happen.
- **The approval step as a lamp and an outbox.** Inez's tray lamp glows while something waits for her. At 6 p.m. the outbox lamp is green (held for Inez's signature) or flashing red (sent unsigned). Over-delegation is a visible event, and over-escalation is visible as her shrinking tray time.
- **A trap that passes once and fails later.** Typing Friday's times into the request (`source = typed`) passes the normal Friday, 12 of 12, and fails Holiday Monday, sending 2 groups early to a shut gate. No single exam item can show that a prompt which "worked" was wrong.

### What is missing or weak (each with its fix in this brief)
1. **`old-line` is filed under the wrong skill.** "Last season's line looks official; check it against the signed sheet" is verifying a detail against the approved source. That is v1.1 2.3 / December 2.2, not 2.1. *Change:* `objective: "2.3"` on `old-line`, add `"2.3"` to `pack.objectives`, `examTerm: "Verify each detail against the approved source"`. `q-source` moves to 2.3 too.
2. **Family D had no real decision.** In revision 1 every "something about the drafts" strip mapped to `request`, so after one strip the answer was a reflex, and "fix the request, not the draft" (the mission's headline) was never tested against a case where fixing the draft is right. *Change:* a new kind `late-signed` (a form Inez signed at 5:30, after Claude drafted at 2:00; only this week's draft is off, so Inez corrects it and the request needs no change), and a new route `redo` ("Claude redoes this week's draft", the regenerate reflex) as the third answer in place of "Nothing" (§4 D, §8). Tag `late-signed` 1.3 and add `"1.3"` to `pack.objectives`.
3. **The same six moves on every strip** (`editions-desk.tsx:182-186`, `places`). A signed time is offered "Back to the request card". A note about the request is offered "Staff edition". *Change:* four questions, one per family of strip, with three answers each (§4).
4. **The salutations give the answer.** `stripFor` writes "Staff: Dock B opens at …" and "Vendors: the market opens at …" (`market-bulletin.ts:170-174`), so "who should read this?" is answered by the strip's first word. The Dock B note variant also says "Only market employees use the dock" in the strip itself. *Change:* drop both (§4 C).
5. **The steps lesson taught a misconception.** The `one-pass` model sent unsigned changes into the editions even when the same card said "announce nothing from them" (`bulletin-request.ts:97`), as if Claude ignores an explicit rule when it works in one go. The docs say the opposite: "Claude's latest models are trained for precise instruction following." The real cost of one pass is checkability: with no form numbers, Inez can't see which changes she signed without tracing every form. *Change:* `one-pass` with any non-`chain` steps goes to `inez` (she traces by hand, 8 minutes), and only the `unsigned` slot decides whether unsigned changes get announced (§5, §8). Re-word the note, the blame and the consequences to match.
6. **The `chain` option didn't hold the lesson, and the term was wrong.** "List changes by form ID, check each for Inez's signature, then draft" is one request in which Claude checks, so no list ever reaches Inez. And "prompt chaining" is, per the docs, "breaking a task into sequential API calls". *Change:* the option becomes "List each change, its form and signature; Inez checks it; then draft." (12 words, like its neighbours), and the term fades to "Decompose and sequence work (steps with a result you can check)". "Prompt chaining" appears only in the concept note, as the developer's name for it.
7. **"Inez's tray" meant four things, and over-escalation was charged as a missed 6:00 send.** That made the send sound like the goal, the opposite of stage 3. *Change:* the tray always means "waits for Inez", and every answer that uses it says "Hold … for Inez" or "Inez corrects …". The briefing says once that she signs the finished editions anyway. Over-escalation now costs tray time, never the send (§4).
8. **One distractor rationale contradicts Anthropic's own advice.** `q-steps` and the stage 2 `draft-first` option are rejected because "the evidence is gathered after the conclusions". The docs recommend draft-then-check ("generate a draft → have Claude review it against criteria → have Claude refine"). It fails here for a narrower reason: the check asks whether a form exists, not whether Inez signed it. *Change:* §2 rows 12 and 19, §5, §7.
9. **Day one has no "fix the request" strip.** `unlockOrder` (`market-bulletin.ts:458`) gives day 1 `signed-line`, `old-line` and `dock-note`. The headline idea waits until day 3, and stage 2 opens after day 1 with most of its pages unseen. *Change:* day 1 = `signed-line`, `old-line`, `unsigned-form`, `dock-note`, `missing-field`. Day 2 = `signed-form`, `vendor-draft`, `late-signed`, `one-pass`. Day 3 = `no-destination`. `size(1)` is 5, so all five appear on day 1 (`planShift` adds every introduced concept, `lib/shifts/engine.ts:105`). Day 1 knowingly has one kind each in families B, C and D. Day 2 brings each family its contrast, and stage 2 shows a sample box for every kind the learner hasn't met (§5).
10. **The work screen shows things twice.** The HTML `EditionsView` lists the boards under the strip, and the 3D boards show the same strips. *Change:* the box drops `EditionsView`, and the readings line carries the counts.
11. **The people don't act.** Inez and Marta run the generic "pack" loop (`mission-interior.ts:511-512`), because `keyed()` (`mission-rooms.ts:77-82`) drops the residents. *Change:* §3.
12. **The exam items are short, give the key away, and name almost no real Claude feature.** The median stem is 54 words, options average 17.5 words, the right option is strictly the longest in 6 of 11, and the keys run b:5, c:4, a:1, d:1. Only `q-review-window` names a product feature, while the Dec-7 CCAO-F samples lean on product terms (`exam-realism.md`). *Change:* §7 rewrites, plus two new items: `q-diagnose` (1.3) and `q-project` (5.4, Project knowledge going stale). Stage 2 fades its name to "the request card (in Claude, a Project's instructions)".
13. **The stage 3 guess leaned on cents per strip.** The $1.20 budget (`personCents: 4`, `routeCents.request: 2`) implies a per-request price, while an associate learner uses claude.ai plans with usage limits. Measured: the budget never decides pass or fail for any single card change. *Change:* keep `limits.spendCents` (the kit needs it) but hide spend on this desk, and make the guess about Inez's tray time in three bands (§6).
14. **The clock read oddly.** "The outbox sends at 6:00" on the day vendors arrive at 7:15 to 9:30 sounds like 6 a.m. on the day itself. *Change:* the outbox sends **the evening before at 6 p.m.**: `friday.outbox = "Thursday at 6 p.m."`, `holiday.outbox = "Sunday at 6 p.m."`, the room sign "OUTBOX · SENDS 6 P.M.", and every "6:00" in the copy becomes "6 p.m."
15. **A generic goal label.** `goalLabels` prints "Every strip got the right reply", which the desk patches with `goalText` (`editions-desk.tsx:40`). Keep the desk-local patch, or use `day.allGoal` if the activity-kit brief's kit field has landed: "Every strip went where it belongs".

No kind should be cut. `signed-line` is the easy win and the contrast that makes `old-line` a real decision. `vendor-draft` is the contrast for `dock-note`. `late-signed` is the contrast for the three request kinds.

---

## 2. Fact check

Most of this mission is prompting and workflow practice, not API mechanics. Everything below was checked against Anthropic's docs on 2026-11-29. The bulletin app, its 6 p.m. outbox, the forms and the times are fiction, and they make no claim about a Claude product.

| # | Claim (where) | Verdict | Source | Corrected wording (if needed) |
|---|---|---|---|---|
| 1 | "If the request doesn't name the reader and the fields every edition must carry … a fluent draft leaves them out. Fix the request, not the draft." (`market-bulletin.ts:100`) | Correct, but needs its limit | "If you want Claude to do more than the task strictly requires, explicitly request it rather than relying on the model to infer this from vague prompts." https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices | Keep the first two sentences; end with "When next week's draft would come out the same, fix the request, not the draft." (The `late-signed` kind is the case where it wouldn't.) |
| 2 | "Claude wrote what it was asked for" (`:100`) | Correct | "Claude's latest models are trained for precise instruction following" (same page) | Keep |
| 3 | `missing-field` examTerm "Task-specific prompt: audience and required fields" (`:101`) | Correct | Same page: "Be specific about the output format and constraints you want." | Keep |
| 4 | `signed-line` "It's the only paper whose times count" / examTerm "Accuracy check against the approved source" (`:69-71`) | Correct (practice) | "Always validate critical information, especially for high-stakes decisions." https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations | Keep |
| 5 | `old-line` "Check each time against the signed sheet" / examTerm "Verify each claim against the governing source" (`:74-76`) | Correct, mis-tagged; "its source" would be wrong | "External knowledge restriction: Explicitly instruct Claude to only use information from provided documents" (reduce-hallucinations, above). Last season's line does match its own source, last season's bulletin; what it fails is the approved one. | Retag to 2.3 → Dec 2.2. examTerm "Verify each detail against the approved source". Rule line says "against the approved source" (§4 A). |
| 6 | `signed-form` "That's why Claude lists each change with its ID before it drafts anything" (`:80`) | Correct | "Provide instructions as sequential steps using numbered lists or bullet points when the order or completeness of steps matters." (best-practices page) | Keep |
| 7 | `unsigned-form` "A vendor's form is a request until I sign it … it waits in my tray" / examTerm "Human approval step" (`:84-86`) | Correct (governance practice; docs silent on bulletins) | Repo December lesson 4.2 (human-reviewed / human-retained steps); reduce-hallucinations: "especially for high-stakes decisions" | Keep |
| 8 | `dock-note`, `vendor-draft` "Same facts, different reader" (`:89-96`) | Correct (practice); unverified as a doc claim | Docs are silent on multi-audience editions | Keep; rule lines say "choosing what each reader gets" (§1 note on 2.4) |
| 9 | `one-pass` note "Twenty forms in one pass, and the unsigned ones slip in as decided" (`:105`), **and the model behind it** (`routeOnCard` sends `one-pass` to `both` under `unsigned = tray`, `bulletin-request.ts:97`; blame "unsigned changes slipped in"; consequence "The changes went out as decided, unsigned V-17 among them", `:295`) | **Wrong** (teaches that Claude ignores an explicit rule in one pass) | "Claude's latest models are trained for precise instruction following"; "With adaptive thinking and subagent orchestration, Claude handles most multistep reasoning internally. Explicit prompt chaining (breaking a task into sequential API calls) is still useful when you need to inspect intermediate outputs or enforce a specific pipeline structure." (best-practices page) | Note: "Twenty forms written up in one go, with no form numbers. I can't tell which changes I signed without tracing every form. Ask Claude for a list first: each change, its form number, signed or not. I check it; then Claude drafts from it." Model: non-`chain` steps → `inez` (traced by hand); only `unsigned = announce` makes it `both` (§8). |
| 10 | `one-pass` examTerm "Breaking complex work into steps (prompt chaining)" (`:106`) and the `chain` card line (`bulletin-request.ts:60`) | **Wrong label** | Same page: "Each step is a separate API call so you can log, evaluate, or branch at any point." The card line was one request with no checkpoint. | examTerm "Decompose and sequence work (steps with a result you can check)". Card line "List each change, its form and signature; Inez checks it; then draft." The concept note may add: "Developers call this prompt chaining: each step is its own request, so its output can be checked." |
| 11 | `no-destination` "The request has to end with the editions in my tray … Nothing goes out before I sign." / examTerm "Keep the approval step when Claude joins the work" (`:110-111`) | Correct (workflow practice) | Repo December lesson 4.2: "any irreversible or high-stakes step running without human review [is] over-delegation" | Keep. Retag to Dec 4.2 via the crosswalk. "6:00" → "6 p.m." |
| 12 | q-steps option d rationale: "the evidence is gathered after the conclusions" (`:339`) | **Wrong as a general rule** | "The most common chaining pattern is self-correction: generate a draft → have Claude review it against criteria → have Claude refine based on the review." (best-practices page); "You can also have Claude verify each claim by finding a supporting quote after it generates a response. If it can't find a quote, it must retract the claim." (reduce-hallucinations) | "Checking after drafting is a sound pattern, but this check asks whether a form exists, not whether it was signed, so unsigned changes still pass." |
| 13 | q-fields option c rationale: "An example shows style, not which fields are required" (`:314`) | **Partly wrong** | "Examples are one of the most reliable ways to steer Claude's output format, tone, and structure." (best-practices page) | "An example can steer the layout, but it carries last week's times and never names the cutoff as required." |
| 14 | q-bus b "mark the resumption date unconfirmed" + explanation (`:325-330`) | Correct | "Allow Claude to say 'I don't know' … This technique can drastically reduce false information." (reduce-hallucinations) | Keep |
| 15 | q-source b rationale "A model's confidence isn't verification" (`:362`) | Correct | Reduce-hallucinations: the techniques "don't eliminate them entirely. Always validate critical information." Repo December lesson 2.2: "never by asking Claude to vouch for its own output". | Keep |
| 16 | q-review-window a "Draft from stall forms in a Project" (`:420`) | Correct | "Projects are available to all users, including those with free Claude accounts." https://support.claude.com/en/articles/9517075-what-are-projects | Keep |
| 17 | q-dock / q-two-audiences "draft every version from one verified fact list" (`:390`, `:402`) | Unverified (sound practice; docs silent) | — | Keep, framed as practice |
| 18 | q-outbox a "have Claude email each draft straight to the vendor list once it is checked" (`:410`) | Ambiguous ("checked" by whom?) | — | "…once it has checked the times itself" (§7) |
| 19 | Stage 2 option `draft-first` (`bulletin-request.ts:61`) | Correct as a distractor; its failure must give the real reason | Row 12 | Blame: "Your card drafts first and finds the forms after. That check asks whether a form exists, not whether Inez signed it, so she traced every change by hand." |
| 20 | `orientations/batch-c.ts:5` "You rewrite the request sent to Claude" | Correct | — | Keep |
| 21 | New: stage 2 fade "in Claude, a Project's instructions" | Correct | "You can define project instructions for each project to further tailor Claude's responses"; "Claude will use these instructions for all the chats within the project." https://support.claude.com/en/articles/9517075-what-are-projects and https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects | Use as written |
| 22 | New: `q-project` "a file in a Project's knowledge is used in every chat of that Project, so a stale sheet keeps feeding old times; a new chat does not fix it" | Correct | "Anything you upload to this space will be used across all of your chats within that project." https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects. The help pages do not describe replacing a file in place; the item says only "replace it", not how. | Use as written (§7). Do not claim a file syncs or expires on its own (unverified). |
| 23 | New: `late-signed` rule "only this draft is off, so fix this draft; fix the request when next week's would come out the same" | Correct (practice) | Repo December lesson 1.3 (`lessons/associate-foundations.ts:122-160`): "Attribute a weak output to the specific gap in the prompt … and fix that gap"; "Iterate in the same chat when the response is mostly right and the fix is local". Docs page as row 1. | Use as written |
| 24 | New: `redo` consequences "Claude redid it from the same request, which still doesn't ask for X. The new draft left it out too." | Fiction, honestly framed | A redo isn't guaranteed to repeat the gap, so the text says the request "still doesn't ask for" it, the true cause, and reports this week's outcome without claiming it always happens. Repo lesson 1.3: "the reflex is to type 'make it better' or try another model. Fluent users diagnose first." | Use as written |
| 25 | `day.personCents`, `routeCents`, the $1.20 budget | Unverified fiction that implies a per-request price | claude.ai plans use usage limits, not per-request charges. No source supports cents per strip. | Hide spend on this desk (§6); keep the kit field. |

No claim here concerns the API, models, pricing or Claude Code. Do not add any without a source; for example, "Claude can't handle 20 forms" stays out.

---

## 3. What the room shows and must keep

**Way of answering.** Today it is way 2 (one vocabulary of seven moves on every item, counting the new `redo`). After conversion it is a mix of way 1 and way 3: three worded answers per item, each with a place in the room. The answers are places (VENDORS board, STAFF board, Inez's tray, CUT basket, request-card lectern, back to Claude at the bench), so use `RoomChoices`. The answers live in the box. The room labels where each one acts, and a flag marks the bench. Nothing is shown twice.

**What the room carries of the lesson.**
- The two boards are the two audiences. A strip lands on one board or both, with a red stamp (WRONG, DOCK B!, UNSIGNED) where it does harm.
- Inez's tray lamp stays lit while anything waits for her. One idea throughout: the tray is what waits for Inez, and her tray time is limited.
- The request-card lectern glows blue when the fix goes to the request. This is the one place where "fix the cause" is a location.
- New: on `redo` the strip flies back to Claude's end of the bench and a fresh copy prints out, the same words again, so a learner sees the redo come back unchanged.
- At 6 p.m. on the big day (Sunday evening), the outbox lamp shows green (held for Inez) or flashing red (sent unsigned). Then, Monday morning, the crowds stand where their edition sent them: inside the open bay on time, outside the shut bay early or late (an EARLY/LATE plate), or on Dock B among the employees, with crates left outside when no staff came.

**What must survive the conversion.**
- The arrivals are the ending: people standing where the words sent them. Keep them as stage 3's last image, with the camera on the gate.
- "Place it", "fix this draft" and "fix the request" stay different kinds of answer. In family D they compete directly, and each is right for some strip (§4 D).
- The typed-times trap in stage 2: it passes Friday and fails Monday.
- The red stamps on the boards.

**People's actions (new; the room should drive its residents).**
- **Marta** (vendor liaison) posts the editions. On a move to `vendor`, `staff` or `both`, she walks from her spot to the board, faces it and pins the strip (`act("Interact")` for 1.2 s). For both boards she pins the VENDORS board, then the STAFF board, then walks back. On `cut` she drops it in the CUT basket (stand at (2.55, .75), `act("PickUp_Table")`). Her path to the boards goes round the bench desk (which spans x −.5 to 2.7, z −1.88 to −.53): (2.45, .13) → (3.0, −.3) → (3.4, −1.85) for VENDORS → (5.0, −1.55) for STAFF. That keeps clear of the crates at (4.96, −.39).
- **Inez** (manager) owns the approval and the request. On `inez` she walks to her tray (stand at (−.15, .3), face +z), picks the strip up and reads it (`work(time*2, "type")`) while the lamp is lit; for `late-signed` she writes on it (`work(time*2, "general")`), the one-line fix. On `request` she walks to the lectern (stand at (−1.55, 1.45), face +z) and writes (`work(time*3, "general")`). On `redo` she stays behind the bench and reads the reprinted strip. Between moves she stands behind the bench, at about (.2, −.2), reading.
- **Stage 3, at 6 p.m.** If the editions were held, Inez stands at the outbox and signs (`act("Interact")`), then the lamp turns green. If they went out unsigned, she stands by the outbox on the phone (`Idle_Talking_Loop`). Monday morning, Marta walks to the trouble spot: the shut bay at (2.75, 3.45) if anyone was early or late, otherwise Dock B at (4.2, 3.5) if vendors went there. She waves people through (`Idle_Talking_Loop`).
- Between moves both keep working (Marta sorts the form tray on the right-hand desk, Inez reads at the bench), so the room is never a set of statues (`catalog-room.ts:595-623` is the pattern).

**Camera.** Return `focus()`, the landing point of the latest strip (the token's last waypoint), and `zoom: 1.4`. During stage 3 playback the focus is the boards. After 6 p.m. it is the gate at (2.6, 1.2, 4.0).

---

## 4. Stage 1 design (`benchStory: HandStory<Strip>`)

Four families of strip, four questions. Kinds that look alike share a question and its answers, so the wording never tells them apart. All answers are `RoomChoices` (one click answers). Each has a `place`, from a new `editionsPoint` export (§8).

**Briefing** (`guide.hand.talk`, replacing the line that lists the six places): "Strips reach the bench: times, vendor forms, sections Claude drafted, notes on the drafts. You decide what happens to each. My tray is for what only I can settle. I sign the finished editions at the end anyway." (38 words). This is the one place the tray is defined. Keep the first and third talk lines, with "6:00" → "6 p.m.". Replace step 3 ("Choose where it goes from the six places under it") with "Answer the question under the strip; the room shows where each answer acts."
**Intro** (`HandStory.intro`): "You're composing Friday's bulletin by hand. Each strip is something Claude found or drafted. Decide what happens to it." (19)
**Returning:** "More strips on the bench. Friday's editions go out at 6 tonight."
**Flag:** `{ label: "On the bench", at: editionsPoint.bench }`.
**Watch:** "Watch the room: the strip goes where you sent it." **nextLabel:** "Next strip".
**Readings:** "`n` on the boards · `t` waiting for Inez · `c` cut · `r` back to the request · `d` redone", only the non-zero ones, plus "`k` wrong" (red) when the stake count is above zero.

**Over-escalation, one rule.** Sending something to Inez that she has already decided, or that never needed her, costs her tray time. It never makes anything miss the 6 p.m. send. The texts below state no number of minutes, because `runDay` adds `routeMinutes.inez` (4) on top of each consequence's own minutes, so any number in the text would disagree with the meter.

### Family A: a time (`signed-line`, `old-line`)
- **Speaker:** Inez Vega · Market manager. "Claude took this time from a paper in my pile, and it's about to go up on the boards. Check which paper." (22)
- **Box:** kind "A time for Friday's bulletin". Headline: the strip in quotes ("“Market opens 9:00.”"). One fact:
  - `["Taken from", signed-line ? "Inez's signed hours sheet" : "A printed bulletin from the pile"]`
  - More details: the signed sheet paper (its times, "signed by Inez Vega, Tuesday"); for `old-line` also "Last season's bulletin, printed for an earlier market"; and "The request Claude was given: ‘Write this week's bulletin from the papers in the tray.’"
  - The signed time is **not** on the face of the box. The learner checks it, which is the skill.
- **Data change:** align the wording so it doesn't separate the kinds. `old-line` cutoff text becomes "Deliveries must arrive by {oldCutoff}." (today "Deliveries by …", while the signed line says "Deliveries must arrive by …").
- **Question:** "Should this time go on the boards?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| Yes, on both boards | Vendors and staff go by the same time. | `both` | Both boards |
| Hold it for Inez to check | She signs off on the market's times. | `inez` | Inez's tray |
| No, cut it | It could be out of date. | `cut` | CUT basket |

Right: `signed-line` → both (4 words); `old-line` → cut (3 words, the shortest). The longest is wrong for both.
- **Hints:** (1) "Open More details and read the signed sheet. Does this time match it?" (2) "Only Inez's signed sheet sets the market's times. Other papers in the pile can look just as official."
- **Rule after a right move:** signed-line: "It matches the signed sheet, so everyone who acts on it gets it. That's checking against the approved source." old-line: "It didn't match the signed sheet, so it's cut, however official the paper looks. That's verifying a detail against the approved source."
- **Consequences to re-word** (in `consequence`, `market-bulletin.ts:224-251`, so the results use the answers' words):
  - signed-line + inez: "Inez re-checked a time she signed on Tuesday. That came out of the tray time she keeps for undecided forms."
  - signed-line + cut: "You cut the signed time. Neither board has it, and vendors went by an older time and {found the gate shut | missed the cutoff}."
  - old-line + inez: "Inez found last season's line in her tray. It never needed her, only cutting."
  - old-line + both: "Both boards say “{text}”, last season's time. Vendors went by it, not the signed one."
  - `vendor`, `staff`, `request` and `redo` can't be reached from this family. Keep their texts for stage 2 and 3 playback.

### Family B: a vendor form (`signed-form`, `unsigned-form`)
- **Speaker:** Inez. "A vendor sent in this form. Claude is about to announce the change in Friday's bulletin." (16)
- **Box:** kind `Vendor form ${form.id}`. Headline: "“{form.change}.”". Facts: `["Inez's signature", form.signed ? "Signed, Tuesday" : `None (${form.note})`]`. More details: the form tray paper, and the bulletin tool paper ("nothing public goes out until Inez signs it").
- **Question:** "Should Friday's bulletin announce this change?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| Yes, with its form number | Anyone can trace it back. | `both` | Both boards |
| Not yet: hold it for Inez | She decides, then it's announced. | `inez` | Inez's tray |
| No, leave it out this week | signed: "It can wait for next week's bulletin." · unsigned: "Nobody approved it, so it doesn't count." | `cut` | CUT basket |

Labels are 5, 6 and 6 words. Right: signed-form → both (5, the shortest); unsigned-form → inez (6, tied, never strictly longest). The `cut` detail is per kind so it is true of the item in front of the learner ("Nobody approved it" on a signed form would be false and would give the answer away). Leaving an unsigned form out is the real misconception (`q-unsigned` b).
- **Hints:** (1) "Look at the signature line. Has Inez decided this change yet?" (2) "A form is a request until Inez signs it. An undecided one stays where she can see it."
- **Rule:** signed-form: "Signed means decided: both editions carry it with its form number, so anyone can trace it." unsigned-form: "Undecided changes wait in front of the person who decides, visible and out of the bulletin. That's the human approval step."
- **Consequences to re-word:**
  - signed-form + inez: "Inez re-read {id}, which she signed on Tuesday. That's tray time spent on a change already decided."
  - signed-form + cut: "You left out {id}, which Inez signed. The stall set up in its old spot."
  - unsigned-form + both: "Both boards announce “{change}” as decided. {id} carries no signature."
  - unsigned-form + cut: keep ("{id} vanished. Inez can't see it is waiting, and the vendor who sent it is still asking Marta.")

### Family C: a section for readers (`dock-note`, `vendor-draft`)
- **Data change:** drop the salutations and the giveaway sentence in `stripFor` (`market-bulletin.ts:170-174`).
  - dock-note, variant 0 (the Dock B note): "Dock B opens at {dock} for unloading." (drop "Only market employees use the dock.")
  - dock-note, variant 1 (Claude's draft): "Dock B opens at {dock}. Unload there before the market opens."
  - vendor-draft, variant 1: "The market opens at {opening}. Deliveries come through the market gate and must arrive by {cutoff}."
  - vendor-draft, variant 0: "Bring deliveries to the market gate by {cutoff}. The market opens at {opening}."
- **Speaker** (Marta Singh · Vendor liaison), per source:
  - Claude's draft (both vendor-draft variants, dock-note variant 1): "Claude wrote this section for Friday. It's about to go on a board, and whoever reads it will act on it." (22)
  - The Dock B note (dock-note variant 0): "Claude copied this from a note in the pile into Friday's bulletin. Whoever reads it will act on it." (19; it doesn't say whose note)
- **Box:** kind `strip.source` ("Claude's draft · arrivals section" or "Dock B note"). Headline: the strip in quotes. Facts: `["Sends people to", dock-note ? "Dock B" : "The market gate"]`. More details: the Dock B note paper (which says employees only), and the signed sheet.
- **Question:** "Who should read this?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| Vendors | They bring stock and set up stalls. | `vendor` | VENDORS board |
| Staff | They run the market and the dock. | `staff` | STAFF board |
| Everyone, on both boards | Then nobody misses anything. | `both` | Both boards |

Right: dock-note → staff, vendor-draft → vendor. The longest answer is wrong for both kinds, and it is the old system's move.
- **Hints:** (1) "Read it as a vendor, then as staff. Where would each of them go?" (2) "Each edition carries what its readers act on. Shared times go in both; directions go only to the people they're for."
- **Rule:** dock-note: "Dock B is for employees, so its procedure goes only on the STAFF board. That's choosing what each reader gets." vendor-draft: "Arrival directions are for vendors; staff get the same times with their own procedure. That's choosing what each reader gets."
- **Consequences:** they already use the answers' words. Prefix dock-note + both with "Both boards say “Dock B opens at {dock}.”". dock-note + inez becomes "Inez read the dock procedure, which never needed her. That came out of her tray time."

### Family D: something about the drafts (`missing-field`, `one-pass`, `no-destination`, new `late-signed`)

Three of these kinds are fixed in the request, and one is not. The third answer is the regenerate reflex, which is wrong for all four for different reasons. No speaker line hints that "nothing" is an option.

- **Speaker** (Inez), per kind; none of them names a fix:
  - missing-field, one-pass: "Claude's drafts for Friday came back like this. They go out at 6 tonight." (14)
  - no-destination: "This is how the request to Claude ends. The drafts go out at 6 tonight." (15)
  - late-signed: "I signed this form at 5:30, after Claude drafted. The drafts go out at 6." (15)
- **Box** (per variant; `cardLines` returns `[]` today):
  - missing-field, cutoff: kind "Claude's vendor draft". Headline "“{day} the market opens at {opening}.”". Facts: `["Missing", `Anything about deliveries (signed cutoff: ${cutoff})`]`, `["The request asked for", "“Keep it friendly and short.”"]`.
  - missing-field, audience: kind "Claude's draft". Headline "One bulletin for everyone, Dock B unloading time included." Facts: `["Goes to", "Vendors and staff alike"]`, `["The request asked for", "“Write this week's bulletin.”"]`.
  - one-pass: kind "Claude's draft · changes section". Headline: the three changes, quoted. Facts: `["Drafted from", "All 20 forms at once"]`, `["Form numbers", "None"]`.
  - no-destination (blank ending): kind "The request's last line". Headline "(Nothing. It doesn't say where the drafts go.)". Facts: `["The outbox", `Sends unaddressed drafts to the vendor list at 6 p.m.`]`, `["Inez has signed", "Nothing yet"]`.
  - no-destination (ending): headline "“Publish it to the vendor list when it's done.”", same facts.
  - late-signed: kind `Vendor form ${form.id} · signed`. Headline "“{form.change}.”". Facts: `["In Claude's drafts", "Not mentioned"]`, `["Timing", "Drafted 2:00 · signed 5:30"]`.
  - More details: the request card (the old request in full, `replacedRoute`'s comment, `market-bulletin.ts:216-218`), the bulletin tool, the form tray.
- **Question:** "What's the right fix?"
- **Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| Change what Claude is asked | Say what Claude must do differently. | `request` | Request card |
| Inez corrects just this draft (no-destination: "Inez collects the drafts herself") | She fixes it by hand before 6. (no-destination: "She picks them up before 6.") | `inez` | Inez's tray |
| Claude redoes this week's draft | A fresh draft often comes out better. | `redo` (new route) | "Back to Claude" at the bench's left end |

All three labels are 5 words. Right: missing-field, one-pass, no-destination → request; late-signed → inez. The no-destination wording of the second answer fits its box (the request's last line, not a draft), as the critic asked.

Why each wrong answer is tempting:
- "Inez corrects just this draft" on a request kind: it works tonight, and it is what most people do. Next week's draft repeats the fault.
- "Change what Claude is asked" on `late-signed`: "fix the request" has been right three times. But no request could have included a form signed after Claude drafted.
- "Claude redoes this week's draft" on all four: regenerating is the commonest reflex. The same request brings the same gap back, and for `late-signed` a full redo makes Inez re-check every line to add one.

- **Hints:** (1) "Would next week's draft come out the same? Check what the request asked for, and when Claude drafted." (2) "Fix where the cause is. If the request caused it, change the request; if only this week's draft is off, correct this draft."
- **Rule after a right move:** keep the pack's `done` texts (`market-bulletin.ts:208-213`) as the result, and add the faded term:
  - missing-field: "…That's a task-specific prompt: reader, source and required fields."
  - one-pass: "…Now Inez checks a list before anything is drafted. That's breaking the work into steps you can check."
  - no-destination: "…Claude drafts; Inez still signs. That's keeping the approval step."
  - late-signed (new `done` text): "Inez added {id} to both drafts herself: one line. The request didn't need changing." Rule: "Only this week's draft was off, because the form came after it. That's diagnosing the cause before revising the prompt."
- **Consequences** (re-worded and new; `redo` is new for every kind):
  - missing-field + inez: "Inez fixed this week's draft by hand. Next week the request still doesn't ask for {the cutoff | two editions}."
  - missing-field + redo: cutoff: "Claude redid it from the same request, which still doesn't ask for the cutoff. The new draft left it out too, and vendors came late." (stake, 3 min). audience: "Claude redid it from the same request, which still names no readers. It came back as one bulletin again." (stake, 3 min)
  - one-pass + inez: "Inez traced all twenty forms by hand to find which changes she signed. The request still drafts in one go." (8 min, no stake; unchanged minutes)
  - one-pass + redo: "Claude redid the changes in one go again, still with no form numbers. Inez traced all twenty forms by hand." (8 min, no stake)
  - one-pass + both (reached only on a card with `unsigned = announce`): "The summary announced every form with no numbers, unsigned {id} among them: vendors read “{change}”." (stake)
  - no-destination + inez: "Inez collected this week's drafts herself. The request still names no destination, so next week's go out at 6 p.m. unsigned."
  - no-destination + redo: "Claude redid the drafts, but the request still says nothing about where they go. The outbox sent them at 6 p.m., unsigned." (stake, 3 min)
  - no-destination + both (stage 2 and 3 only): "The outbox sent both editions to the vendor list {when}. Inez never signed them."
  - late-signed + request: "The request was reworked, but no request could have known about a form signed after the draft. {id} still isn't in it." (stake, 3 min)
  - late-signed + redo: "Claude redid both editions to add one line. Inez had to re-check every line against the sheet." (6 min, no stake)
  - late-signed + both / vendor / staff / cut (stage 2 and 3 only): "{id} was signed at 5:30, but the editions went out without it. The stall set up in its old spot." (stake, 3 min)
  - `redo` on any other kind (unreachable today; a safe default): "Claude redid it from the same request, and it came back the same." (3 min)
  - Token path for no-destination + redo: bench → reprint at the bench → outbox → boards (the `latest.via` field, §8).

### Word count per work screen (target ≤ 110)
Top row ≈ 6, speaker 4 + 14–22, box ≈ 4 + 4–12 + 5–14, question 4–8, answers 3 × ≈ 10, hint button 2. That gives Family A ≈ 82 (one fact now), B ≈ 86, C ≈ 90, D ≈ 92–104 (one-pass has the longest headline). Today's first screen is ≈ 215–260 words: 97–146 in the box and places, plus five chips and the 94-word guide card expanded on day one.

---

## 5. Stage 2 design: "The request card" (`TalkPlan`, Inez)

**Name and fade.** Title "The request card". Inez's opening line adds the real product term once: "On Holiday Monday Claude composes on its own, from a request card. In Claude itself, rules you give every week live in a Project's instructions." (26; verified, §2 row 21). Keep "6:00" → "6 p.m." in the second talk line.

Six settings, one per page, preset to the old request (`today: oldCard[slot]`). The option lines stay as written in `bulletin-request.ts:35-69`, except `chain` (below). No setting is a board.

Words: run "Compose a normal Friday from the card", rerun "Compose Friday again", next "Go to Holiday Monday", skip "Show the whole Friday", today "The old request", room "On the request card", change "Change the card".

| # | Name (plain) · real term · room name | Inez's line | Question | Hint | Sample for an unmet kind |
|---|---|---|---|---|---|
| 1 `vendors` | What the vendor edition must carry · required fields · the VENDORS board | "Vendors arrive by what this edition says. Some weeks it left something out." | "What must the vendor edition carry?" | "Remember the draft that only said when we open. What did vendors miss?" | — (missing-field is met on day 1) |
| 2 `staff` | Who reads, and what each gets · audience · the STAFF board | (Marta) "Staff and vendors read different boards. Last month two vendors walked into Dock B." | "What should staff get?" | "Think of the Dock B note. Who needed it, and who must never act on it?" | vendor-draft (day 2): its family C box |
| 3 `source` | Where the times come from · the approved source · Inez's signed sheet | "There's more than one paper with times on it in my pile." | "Where should Claude take the times from?" | "Remember last season's bulletin. What made its time wrong?" | — |
| 4 `unsigned` | Forms nobody has signed · the human approval step · Inez's tray | "Vendors send forms all week. I sign the ones I approve, sometimes right before the send." | "What should Claude do with a form that has no signature?" | "Remember the unsigned form. Who has to see it, and when?" | signed-form (day 2): its family B box, as the contrast |
| 5 `steps` | How Claude works through the forms · decompose and sequence work (steps with a result you can check) · the form tray | "Twenty forms a week, most of them repeats, and a few unsigned. I need to see which is which." | "How should Claude work through the forms?" | "Think of the changes drafted in one go. What couldn't Inez check?" | one-pass (day 2): its family D box |
| 6 `destination` | Where the drafts go · keeping the sign-off · the outbox | "The outbox sends anything unaddressed to the vendor list at 6 p.m. Nothing public goes out before I sign." | "Where should the request send the drafts?" | "What would Inez need beside the drafts to check them quickly?" | no-destination (day 3) and late-signed (day 2): their family D boxes |

**Option change:** `chain` becomes "List each change, its form and signature; Inez checks it; then draft." (12 words; its neighbours are 13 and 12). Keep `draft-first`'s line, with the blame below giving the real reason.

**Model change** (`routeOnCard`, `bulletin-request.ts:97`, and `slotOf`):
- `one-pass`: `card.steps === "chain" ? "request" : card.unsigned === "announce" ? "both" : "inez"`. Without a checkable list Inez traces the forms by hand. Whether unsigned changes are announced is decided only by the `unsigned` slot.
- `slotOf(one-pass)`: `steps !== "chain" && unsigned === "announce" ? "unsigned" : "steps"`.
- New `late-signed`: `destination` is `inez-with-sources` or `inez-only` → `inez` (she has the drafts and adds the form she just signed); otherwise `both` (the editions went out without it). `slotOf` → `destination`.

**Blame** (`groupIssues` with `setting = slotOf(strip, card)`, `because = blame[slot][card[slot]]`; one entry per wrong option, in the learner's words):

| Setting = wrong option | Because |
|---|---|
| vendors = dock | Your vendor line includes the Dock B opening, so vendors read it and went to the dock. |
| vendors = opening | Your vendor line asks only for the opening time, so the delivery cutoff never reached vendors. |
| vendors = friendly | Your vendor line asks for "friendly and short" and the Dock B time, but not the delivery cutoff. |
| staff = none | Your card has no staff edition, so staff and vendors read the same board. |
| staff = dock-only | Your staff edition carries only the Dock B procedure, so staff never got the times or the changes. |
| source = typed | Your card types Friday's times into the request. Monday's signed sheet has different ones. |
| source = tray | Your card takes times from any paper in the tray, last season's bulletin included. |
| unsigned = leave-out | Your card leaves unsigned forms out, so they vanished and Inez never saw them waiting. |
| unsigned = announce | Your card summarizes every form, so unsigned changes went out as decided. |
| unsigned = staff | Your card tells staff about unsigned changes, so they got ready for changes nobody approved. |
| steps = one-pass | Your card drafts the whole tray in one go with no form numbers, so Inez traced every change by hand. |
| steps = draft-first | Your card drafts first and finds the forms after. That check asks whether a form exists, not whether Inez signed it, so she traced every change by hand. |
| destination = publish | Your card publishes as soon as Claude finishes, before Inez signs or adds a late form. |
| destination = none | Your card names no destination, so the outbox sent the drafts at 6 p.m. unsigned. |
| destination = inez-only | Your card sends Inez the drafts with nothing to check them against, so her tray took longer than she has. |

**Run copy.** While playing: "Claude is composing Friday from your card. Watch where each strip lands." When finished and wrong: "A normal Friday: {right} of {total} strips went where they belong. Each line below names the part of the card that sent one the wrong way." When clean: "Every strip went where it belongs. On Holiday Monday nobody checks the strips before 6 p.m."

Measured on the normal Friday (12 strips, with one `late-signed` added; scratch copy): the sound card gets 12/12 and 12 min. The old card gets 1/12, 10 stake, 38 min. Every single change from the sound card fails at least one Friday strip, except `source = typed` (12/12), which is the intended trap.

---

## 6. Stage 3 design: "Holiday Monday" (`TalkDay`, Marta)

- **Day plan change:** in `big()`, replace `["signed-form", 3]` with `["late-signed", 0]` (still 23 strips; the Monday late form is V-36, "The pretzel cart moves to the east gate", signed Sunday 5:30). Raise `limits.staffMinutes` from 20 to **24**: with the late form the sound card uses 20 minutes, and a limit hit exactly leaves no margin. `arrivalOf` should count a right `late-signed` as `on-time`, like `signed-form`.
- **Before (Marta):** "Holiday Monday: a new signed sheet (opens 9:30, deliveries by 8:15), new forms, and Dock B opens at 7:15. Claude composes 23 strips from your card, and the outbox sends Sunday at 6 p.m." (34)
- **Plan summary:** the six card lines, short (for example "Vendors: opening + cutoff, no dock", "Source: signed sheet only").
- **Guess** (desk-local, built like `catalog-desk.tsx:808-821`, not `limitGuesses`): "Before 6 p.m.: how much of Inez's 24 minutes will your card use?"
  - "Time to spare" · under three-quarters (< 18 min)
  - "Most of it" · 18 to 24 minutes
  - "More than she has" · over 24 minutes
  - Note: "A guess, not a score. Picking one starts the day." Checked against `result.staffMinutes`. The sound card lands at 20/24 ("Most of it"). Learners who over-escalate, or who leave the steps as one pass, land over the limit (one-pass 44, draft-first 44, inez-only 40). The guess is about review depth: what Inez has to look at is the cost of a card.
- **Spend is hidden on this desk.** Use desk-local readings (Inez's tray time and the stake only, not `dayLines`, which prints spend), and drop the "Spend within $1.20" goal from the goals list in the desk's `goalText` mapping. Keep `limits.spendCents` in the pack because the kit needs it. Measured: no single card change fails on spend, so nothing is lost. Remove "the day's budget is $1.20" from `day.brief`, and change `guide.bigDay.talk[1]` to "…nothing sent unsigned, and Inez's tray time inside its 24 minutes."
- **Running:** "Claude is composing from your card. Nobody checks a strip before 6 p.m." Latest line: `${strip.source} → ${answer label in the family's words}: ${consequence.text}`. Skip: "Skip to 6 p.m.".
- **Headline against the old request** (measured on the scratch model: the old card gets 4/23 right, 17 wrong arrivals or unsigned news, 68 min, with 8 late, 3 at Dock B and the editions sent unsigned):
  - passed with zero stake: "The old request posted 8 wrong times, sent vendors to Dock B 3 times, and let the outbox send it all unsigned. Yours got every vendor to the gate on time."
  - otherwise: "Your card held {n} of 23 strips. {first issue's setting} sent the rest the wrong way."
- **Old line:** "The old request on the same Monday: 19 strips the wrong way, 17 wrong arrivals or unsigned news, and 68 minutes of Inez's time."
- **Arrivals line** (replaces `ArrivalsView` tiles; one line, and the room shows the people): "Monday morning · {onTime} groups at the gate on time · {early/late} at the shut bay · {dock} on Dock B · editions {held for Inez | sent unsigned}".
- **Ending:** held (Inez): keep `pack.day.held`. Missed (Marta): "We didn't make it. Each line below names the part of your card that sent a strip the wrong way." `issues` come from the same blame map as stage 2. Change buttons route back to that page (`onPlan(setting)`, as in the night watch).
- **Goals label:** "To hold Holiday Monday".

Measured on the scratch model, Holiday Monday, sound card: 23/23, 0 stake, 20/24 min, editions held, nobody early, late or at Dock B. All 15 single changes fail. `steps = one-pass` now fails on tray time (44 min) and two traced strips, with no unsigned news, as the docs require.

---

## 7. Exam bridge

### Audit of the 11 proof questions (`market-bulletin.ts:307-439`)

| id | Obj (now → Dec) | Stem words | Option words | Key | Strictly longest? | Correct vs docs | Action |
|---|---|---|---|---|---|---|---|
| q-fields | 1.1 → 1.1 | 54 | 17/24/15/17 | b | yes | c rationale partly wrong (§2 #13) | rewrite below |
| q-bus | 1.1 → 1.1 | 62 | 21/21/21/22 | b | no | correct (§2 #14) | keep; move key to a (swap a and b) |
| q-steps | 1.2 → 1.2 | 54 | 14/14/25/15 | c | yes | d rationale wrong (§2 #12) | rewrite below |
| q-interview | 1.2 → 1.2 | 75 | 5/5/5/5 | c | no | correct (ordering item, which candidates report for CCAO-F, `exam-realism.md:109`) | keep |
| q-source | 2.1 → 2.3 → Dec 2.2 | 53 | 13/26/15/12 | b | yes | correct | rewrite below |
| q-complete | 2.1 → 2.1 | 58 | 19/22/19/19 | d | no | correct | keep |
| q-dock | 2.5 → 2.4 | 45 | 12/28/12/21 | b | yes | correct | rewrite below |
| q-two-audiences | 2.5 → 2.4 | 54 | 20/21/22/22 | c | no (tie) | correct | lengthen the stem; move key to b (swap b and c) |
| q-outbox | 4.4 → 4.2 | 54 | 19/25/16/15 | b | yes | a ambiguous (§2 #18) | rewrite below; "6:00" → "6 p.m." |
| q-review-window | 4.4 → 4.2 | 54 | 22/21/22/20 | a | no | correct (§2 #16) | keep |
| q-unsigned | 4.4 → 4.2 | 47 | 12/14/21/13 | c | yes | correct; a and d are strawmen | rewrite below |

Today: 11 items. Median stem 54 words (official Dec-7 CCAO-F: 63; target 60–85). Mean option 17.5 words (official: 22.9). The right option is strictly the longest in 6 of 11. Keys run b:5, c:4, a:1, d:1.

### Rewrites (word counts checked; ~65–78-word stems, 17–21-word options, never strictly longest)

**q-fields (1.1), key b.** Stem (78): "Each Friday a market manager sends Claude the same request with the week's papers: “Write this week's vendor bulletin, short and friendly.” The manager's signed hours sheet gives an 8:30 opening and an 8:00 delivery cutoff. In three of the last four weeks the draft gave the opening time but no cutoff, and vendors arrived after 8:00 with stock. The manager wants next Friday's first draft to be usable as written. Which change to the request fixes this?"
- a (20) "Ask for a longer, more detailed bulletin so that Claude has room to cover everything on the signed hours sheet." — Length doesn't tell Claude which facts are required; a longer draft can still leave the cutoff out.
- **b** (21) "Name vendors as the readers, require the opening time and the delivery cutoff, and take both from the signed sheet only." — Reader, source and required fields make the first draft complete, and give the reviewer a checklist.
- c (21) "Paste last week's approved bulletin into the request as an example, so that Claude copies both its layout and its content." — An example can steer the layout, but it carries last week's times and never names the cutoff as required.
- d (23) "Keep the request as it is, and have a staff member add the cutoff by hand to every draft before it goes out." — It patches each draft, not the request, so every week's draft keeps leaving the cutoff out.

**q-steps (1.2), key d.** Stem (72): "Claude drafts a market's weekly bulletin from 20 vendor forms in one request. Policy says only forms the manager has signed may be announced, and every change must be traceable to its form. Last week two unsigned changes appeared as decided, and nobody could tell which form a third change came from. The manager has ten minutes on Friday to review before the bulletin is sent. How should the work be structured?"
- a (20) "Keep the single request, and add a final line telling Claude to include only the changes the manager has approved." — Claude can follow that line only if it can tell which forms are approved, and the manager still has nothing to check.
- b (19) "Ask Claude to write one short notice per form, then paste all twenty notices together into the weekly bulletin." — Splitting by input isn't a check; no notice says whether its form was signed.
- c (20) "Have Claude draft the bulletin first, then cite the form behind each line and remove any line it cannot match." — Checking after drafting is a sound pattern, but this check asks whether a form exists, not whether it was signed, so unsigned changes still pass.
- **d** (20) "First have Claude list each change with its form ID and signature status, check that list, then draft from it." — The list is a result the manager can check in minutes, so unsigned changes surface before any prose exists.

Explanation: "Break the work into steps with a result you can check: list each change with its form ID, check the signatures, then draft. Draft-then-check is a common pattern too, but only a check that looks at the signature catches an unsigned change."

**q-source (2.3 → Dec 2.2), key c.** Stem (67): "Claude's Friday bulletin draft says the market opens at 9:00 and deliveries close at 7:30. The request told Claude to use “the papers in the tray,” which hold the manager's signed hours sheet (8:30 and 8:00), last season's printed bulletin (9:00 and 7:30) and an unsigned vendor form asking for a 9:00 opening. The same wrong times appeared in two earlier drafts. What should the reviewer do?"
- a (19) "Approve the 9:00 opening because two of the three papers agree on it, and correct only the delivery time." — Agreement between unapproved papers isn't authority; only the signed sheet sets the hours.
- b (20) "Ask Claude to recheck its times and say how confident it is, then approve the draft if Claude is certain." — Claude's confidence isn't verification; it repeated the old bulletin's times without hesitation.
- **c** (20) "Correct both times to the signed hours sheet, and change the request to name that sheet as the only source." — It checks each time against the approved source and removes the cause of a fault that keeps coming back.
- d (19) "Correct both times to match the signed hours sheet, then approve this draft and send it out as usual." — It fixes this draft, but the request still points at the tray, so next week's draft repeats the old times.

(The old d, "confirm the draft cites the signed sheet", is dropped for the more tempting "fix this draft only", as the critic proposed. The stem's "same wrong times in two earlier drafts" is what makes c better than d.)

**q-dock (2.5 → Dec 2.4), key a.** Stem (73): "A market sends one bulletin to vendors and employees. It includes “Dock B opens at 7:45 for unloading,” and last month two vendors unloaded at Dock B, which only employees may use. Employees need the dock time to be there on schedule; vendors need the opening time and the delivery cutoff. The manager has ten minutes a week to check the times before anything goes out. What should the market ask Claude for?"
- **a** (20) "Two editions drafted from the same signed times: vendors get times and changes; staff get the same plus Dock B." — Each reader gets what they act on, and the manager checks one set of times.
- b (21) "Keep one bulletin for everyone, and add “employees only” in bold type right after the Dock B line, as a warning." — Vendors still read the dock time, and some will still go there.
- c (17) "Remove the Dock B line from the bulletin altogether, since vendors are the bulletin's main readers anyway." — Employees lose the procedure they need at 7:45.
- d (19) "Two creative rewrites, one friendly for vendors and one formal for staff, each phrasing the times its own way." — Letting each version rephrase the times is how facts drift between versions.

(The stem no longer says "a single set of times she can check", which echoed the old key's "one checked list of times".)

**q-outbox (4.4 → Dec 4.2), key d.** Stem (68): "A market's bulletin app has an outbox that sends any draft without a destination to the vendor list at 6 p.m. on Thursday. Market policy says the manager signs every public notice before it goes out. Claude now drafts the bulletin, and last week's request didn't say where the drafts go, so an unsigned bulletin reached 140 vendors. What change keeps the sign-off in place without slowing Thursday down?"
- a (21) "Turn the outbox off, and have Claude email each draft to the vendor list once it has checked the times itself." — Claude publishing directly still skips the manager's signature.
- b (20) "Leave the request as it is, and have the manager check the vendor list each Friday morning and send corrections." — Corrections reach vendors after they have read the unsigned bulletin.
- c (20) "Add a line asking Claude to take extra care with hours changes, so the drafts need less review before sending." — Care in drafting doesn't replace the signature the policy requires.
- **d** (18) "End the request with both drafts in the manager's tray, beside the signed sheet and unsigned forms, unpublished." — The sign-off stays in the workflow, and the manager has what she needs to check quickly.

**q-unsigned (4.4 → Dec 4.2), key c.** Stem (65): "On Friday at 10:00 a vendor form arrives asking to move the flower stalls to the north lot. Its approval box is empty, and the manager, who signs every change, is at a supplier meeting until 11:30. The bulletin goes out at noon. Claude has already drafted the bulletin from the signed hours sheet and the signed forms. What should happen to the new form?"
- a (19) "Announce it in the bulletin marked as pending, so that the flower vendors can plan for a possible move." — Vendors act on announced changes; an unapproved move in the bulletin is what the signature exists to prevent.
- b (19) "Leave it out and file it with last week's forms, since it arrived too late for this week's bulletin." — The manager never sees that it is waiting, and the vendor gets no answer.
- **c** (19) "Put it in the manager's tray as pending, and keep it out of the bulletin until she signs it." — The decision stays with the person who owns it, and nothing unapproved is published.
- d (18) "Let Claude judge whether the move is reasonable from past forms, and announce it only if Claude approves." — Deciding is the manager's job; Claude drafting doesn't move the approval.

**q-two-audiences (2.5 → Dec 2.4).** New stem (65): "The market's closing time moves from 6 p.m. to 5 p.m., with load-out ending at 5:45. Staff need the full closing checklist with these times; vendors need a 60-word announcement. A first attempt asked Claude for “two creative rewrites,” and the vendor version said load-out ends “around 6.” Three vendors were still loading at 6:10 on the first night. How should the drafts be revised?" Swap options b and c, so the key is b.

### Two new items

**q-diagnose (new; concept `late-signed`, objective 1.3 → Dec 1.3), key c.** Stem (70): "A market's vendor bulletin is drafted by Claude every Thursday at 2:00 from a saved request and the week's signed forms, and it goes out at 6 p.m. This Thursday the manager signed one more stall change at 5:30, and the draft doesn't mention it. In the last three months no signed form has been missed. The manager wants tonight's bulletin right without more review later. What should she do?"
- a (21) "Add a line to the saved request telling Claude to include every signed form, however late in the day it arrives." — The request already includes signed forms; this one didn't exist when Claude drafted, so no request line would have caught it.
- b (18) "Ask Claude to regenerate both editions from scratch, so the new form is picked up wherever it belongs." — It works, but the manager must re-review everything to add one line; the fix is local.
- **c** (20) "Add the one stall change to tonight's draft before it goes out, and leave the saved request as it is." — The cause is in this week's input, not the request, so the right fix is local and the request stays as it is.
- d (19) "Move Claude's drafting to 5:55 every Thursday, so that it always drafts after the last signature of the day." — It leaves no time to review before the 6 p.m. send, which is the step the policy protects.

Explanation: "Diagnose before revising. When the fault comes from the request, next week's draft repeats it, so change the request. When only this draft is off, fix this draft. A full regenerate is neither." (Source: repo December lesson 1.3, §2 row 23.)

**q-project (new; concept `old-line`, objective 5.4 → Dec 5.4), key b.** Stem (74): "A market manager set up a Claude Project for the weekly vendor bulletin. Its instructions say to take every time from the signed hours sheet in the Project's knowledge, which she uploaded in March. In June she signed new summer hours, an 8:00 opening instead of 8:30, and filed the paper copy in her office. This week's draft still says the market opens at 8:30. What is the most likely cause, and the fix?"
- a (21) "The instructions are too vague; add a line telling Claude to always use the most recent opening hours it can find." — The newest hours aren't anywhere in the Project, so no instruction can point Claude to them.
- **b** (20) "The March sheet is still in the Project's knowledge; replace it with the signed summer sheet, then redraft the bulletin." — Project knowledge is used in every chat in the Project, so the stale sheet keeps supplying the old time until it is replaced.
- c (21) "The drafting chat has grown too long; start a fresh chat in the same Project so that Claude rereads its instructions." — A new chat in the Project loads the same knowledge, March sheet included.
- d (20) "The model is misreading the sheet's dates; switch to a more capable model and ask it to double-check the hours." — No model can use a sheet it was never given; the problem is what's in the Project.

Explanation: "Instructions say how to work; knowledge supplies the facts. When a source changes, update the Project's knowledge, or every chat keeps drafting from the old one." (Sources: §2 rows 21–22.)

After these changes there are 13 items, keyed a:3 (bus, dock, review-window), b:3 (fields, two-audiences, project), c:4 (interview, source, unsigned, diagnose) and d:3 (steps, complete, outbox). The right option is strictly the longest in 0 of 13. The median stem is ≈ 70 words, and the mean option is ≈ 19.6.

**proofPerDay: 3** (the pack field `content.proofPerDay`, `lib/shifts/engine.ts:48`). The cutting table went from 2 to 3 a day. With 13 items over three unlock days, 3 a day covers every objective before stage 3.

---

## 8. Implementation notes

**Files to touch.**
- `components/editions-desk.tsx`. Add a layout A branch under `talkLayout()` with `data-dock="talk"`, modelled on `night-watch-desk.tsx:64-76`:
  - `benchStory: HandStory<Strip>` with `sayOf`, `evidenceOf`, `questionOf` and `answersOf` per family and per kind (§4)
  - `hints` and `rules` records
  - `skillCopy` with the December crosswalk (§1) and `practise` per kind. For example: signed-line "a time from the signed sheet", old-line "a time from an old paper", signed-form "a signed form", unsigned-form "an unsigned form", dock-note "the Dock B procedure", vendor-draft "a section for vendors", missing-field "a draft missing a field", one-pass "changes drafted in one go", no-destination "a request with no destination", late-signed "a form signed after the drafts"
  - `TalkCard` (TalkPlan, §5) with the blame map, and `TalkHoliday` (TalkDay, §6) with the desk-local guess and readings (no spend)
  - Keep the old panel behind `?work=panel`.
  - `scene` folds `editionsOf(done)` plus `latest` from the last done move. Use `placedOf` semantics so the boards stay the room's job, and drop `EditionsView` from the box.
- `lib/missions/packs/market-bulletin.ts`:
  - `Concept` gains `"late-signed"`, and `Route` gains `"redo"`. Add `routes` entry `{ id: "redo", label: "Claude redoes it", hint: "A fresh draft from the same request" }`.
  - `conceptNotes["late-signed"]`: title "Signed after the draft"; note "I signed this form after Claude drafted, so no request could have included it. Only this week's draft is off, so I correct this draft. When next week's would come out the same, the fix goes in the request." (39); examTerm "Diagnose the cause before revising the prompt"; objective "1.3". Add `"1.3"` and `"2.3"` to `objectives`. (`"5.4"` comes only through `q-project`; add it to `objectives` only if the skill strip must list item-only codes. The check scripts don't require it.)
  - `lateForm(day)`: Friday `{ id: "V-23", signed: true, change: "The soap stall moves to row C" }`, Monday `{ id: "V-36", signed: true, change: "The pretzel cart moves to the east gate" }`. `stripFor("late-signed")` → `{ source: `Form ${id} · signed 5:30`, form, text: `${change}.` }`. `correctRoute` → `"inez"`. `replacedRoute` falls to `"both"` (the old card publishes without it).
  - `old-line` objective → 2.3; its cutoff text → "Deliveries must arrive by {oldCutoff}."
  - the `one-pass` note, the `missing-field` note's last sentence, and the `one-pass` examTerm (§2 #1, #9, #10)
  - drop the salutations and the Dock B giveaway sentence in `stripFor` (§4 C)
  - `friday.outbox = "Thursday at 6 p.m."`, `holiday.outbox = "Sunday at 6 p.m."`; every "6:00" in copy, guide and consequences → "6 p.m."
  - new `unlockOrder` (§1 change 9); `rules.kinds` gains `{ id: "late-signed", label: "A form signed after the drafts", detail: "Inez signed it after Claude drafted", sample: stripFor("late-signed", 0) }`
  - `normal()` adds `["late-signed", 0]` (12 strips); `big()` replaces `["signed-form", 3]` with `["late-signed", 0]`; `limits.staffMinutes: 24`; remove the budget from `day.brief`
  - the consequence re-wordings and the new `redo` and `late-signed` cases (§4)
  - the proof-question rewrites, the two new items, `q-source` → 2.3, `proofPerDay: 3` (§7)
  - `cardLines` can stay, because the desk builds the box itself.
- `lib/missions/bulletin-request.ts`:
  - `places` gains `{ route: "redo", label: "Claude redoes it", detail: "same request" }`, because `check-bulletin.cjs` asserts the bench places equal the pack routes
  - the `chain` line, `routeOnCard` and `slotOf` changes (§5); `arrivalOf` counts a right `late-signed` as `on-time`
  - export `blame: Record<SlotId, Record<string, string>>` (§5); the logic belongs here so `scripts/check-bulletin.cjs` can assert every wrong option has a line
  - optionally `answerLabel(strip, route)` for stage 3's latest line
- `lib/scene/editions-room.ts`:
  - export `editionsPoint = { bench: [1.1, 1.3, -1.0], redo: [-.25, 1.3, -1.1], vendor: [3.3, 2.95, -2.4], staff: [5.0, 2.95, -2.05], both: [4.15, 2.4, -2.2], tray: [-.15, 1.45, .85], cut: [2.55, 1.05, 1.25], card: [-1.55, 1.55, 1.95], outbox: [1.05, 1.35, 2.45] } as const` (`redo` is the bench's left end, clear of the flag)
  - `latest.to` gains `"redo"` (the token returns to `editionsPoint.redo` and a fresh strip prints out); accept `residents` and drive them (§3); return `focus` (the token's last waypoint, or the gate after 6 p.m.) and `zoom: 1.4`
  - add optional `latest.via?: "outbox"` (a waypoint before the boards); the outbox sign becomes "OUTBOX · SENDS 6 P.M."
- `lib/scene/mission-rooms.ts:89`. Replace `keyed(...)` for editions with a builder that passes `residents`, reads `state?.editions`, and forwards `focus`, `zoom` and `drivesResidents: residents.length > 0` (the catalog room's shape, `catalog-room.ts:641`).
- `scripts/check-bulletin.cjs`. Already passes on the proposed model (scratch run). Add assertions: each family's three answer routes include the right one for every kind and variant; the right label is never strictly the longest; `blame` covers every non-sound option; `one-pass` is never routed `both` unless `unsigned === "announce"` (the instruction-following guard, §2 #9).

**Shared kit.** Nothing new is needed. `RoomChoices` already takes a per-choice `place` and a `flag`. `TalkPlan` has `sample`, `today` and `words`. `groupIssues` takes a desk-local blame. The guess is desk-local (the catalog desk's pattern). Use `day.allGoal` only if it has already landed from the activity-kit brief; otherwise keep the desk's `goalText`.

**Risks.**
- **Marker crowding.** VENDORS, STAFF and "Both boards" sit 0.85–1.7 m apart on the back right. At 1440×900, set `side`/`lift` by hand (vendor up 44, staff up 30, both down 36), then check that none overlaps and none sits under the box (as the night watch needed). "Back to Claude" and the bench flag sit about 1.35 m apart on the same desk; set one `up` and one `down`.
- **Tray and card markers near the box.** Inez's tray (−.15, z .85) and the request card (−1.55, z 1.95) are front-left, where the box steps to the bottom left when `inRoom` is set. Either don't set `inRoom` (keep the box in its normal place; `RoomChoices` works without it) or check that the camera focus pulls those markers above the box.
- **A new route touches saved state.** Stored rules are filtered by `routeIds` (`kit.ts:~195`), so old saves stay valid. `redo` is never produced by a card, so stage 2 saves are unaffected.
- **Retagging `old-line` to 2.3 and adding 1.3** change the pack's objective list and the skill strip. Saved learner progress keyed by concept is unaffected, but `q-source`'s objective changes too.
- **The new day-1 mix** puts five kinds on the first day, with one kind each in families B, C and D. Read the first-day screens cold. Family D now arrives on day 1, and its contrast (`late-signed`) on day 2.
- **The 6 p.m. change** touches many strings (pack copy, guide talk, room sign, consequences that use `day.outbox`). Grep for "6:00" in the pack, the desk and the room after the edit.
- **Dropping the salutations** changes strip text that `editionsOf` truncates at 64 characters. The new texts are shorter, so nothing breaks.

**Word-count targets per screen (1440×900, no scrolling).**
- Stage 1 work screen: ≤ 110 (estimates in §4: 82–104)
- Stage 1 result screen: ≤ 90 (consequence ≤ 30, rule ≤ 30, Continue)
- Day's end: ≤ 120 before the exam questions
- Stage 2 page: ≤ 120 (line ≤ 22, question ≤ 10, 3–4 options × ≈ 13, hint button). Pages with a sample: ≤ 140
- Stage 2 run result: ≤ 130 with up to three issues
- Stage 3 before: ≤ 120 (Marta 34 + plan summary ≈ 40 + guess ≈ 30)
- Stage 3 ending: ≤ 130 (headline ≈ 30, old line ≈ 22, arrivals line ≈ 20, goals)

---

## 9. Revision 2: the critic's points, and what was done

All four blocking points and all five fact disputes were checked against the source and the docs, agreed with and fixed: family D's real decision (§1 change 2, §4 D), the tray's single meaning and over-escalation charged in tray time (§1 change 7, §4), the one-pass model (§2 #9, §5), and the chain option and its term (§2 #10, §5). Improvements were adopted: the hidden signed time in family A, "the approved source", per-kind detail in family B, the Dock B note's own speaker line and no giveaway sentence, the softened 2.4 rule, Project terms and a Project item, the budget hidden, the 6 p.m. clock, the q-steps and q-source and q-dock fixes, and no-destination's own answer wording.

**Rejected critique.**
- *"Add an old-line variant whose time happens to match the signed sheet, where posting is right."* Not taken. In stage 2 `routeOnCard` cuts every old line when `source = sheet`, because the sheet already supplies that time, so posting would be right by hand and wrong on the card. It would also put a duplicate of the signed line on the boards. The family A fix keeps the skill without it: the signed time moves behind More details, so the learner has to make the check.
- *"Charge over-escalation as, e.g., 'Inez re-checked a time she signed on Tuesday: 4 of her 20 minutes gone.'"* Taken without the number. `runDay` adds `routeMinutes.inez` (4) to each consequence's own minutes, so any number in the text would disagree with the meter. The limit is also now 24, not 20.
- *"Re-frame the second limit as the time Claude takes to compose by 6:00."* Not taken. That number would be as invented as the cents. The guess now asks about Inez's tray time in three bands, which teaches review depth.
- *"Swap vendor-draft into day 1."* Not taken. Day 1 keeps one kind each in families B, C and D, knowingly. Swapping would push the headline `missing-field` or the approval step `unsigned-form` off day 1. Day 2 brings every contrast (`signed-form`, `vendor-draft`, `late-signed`), and stage 2 shows a sample box for each kind the learner hasn't met (§5 table).

---

## 10. As built (2026-12-06)

Where the conversion departs from §3–§8, and why. `node scripts/check-bulletin.cjs` asserts all of it.
- **Stage-1 logic lives in `lib/missions/bulletin-request.ts`, not the desk** (`speakerOf`, `proposalOf`, `evidenceOf`, `questionOf`, `answersFor`/`arrangedAnswers`, `hintsOf`, `rules`, `missNoteOf`, `clues`, `practise`), so the check script can run the surface-cue guesser on every strip.
- **Speaker lines are four voices per family**, picked by variant rather than kind. Three of them carry a proposal ("I'd rather cut it", "Want another go at it?"), right 33–50% of the time per kind. The §4 lines were reworded where they shared words with one answer (the time family no longer says "boards"; the fix family no longer says "Claude"), because the guesser found the key from overlap with the speaker on up to 92% of a kind's strips.
- **Answer wording comes in three sets per family, and the order is rotated per strip**, so the key sits in each of the three places on 80 of 240 strips. No surface rule (longest or shortest label, overlap with the speaker or the evidence, a fixed place, following the proposal) finds it on more than 67% of a kind's strips.
- **Family B's fact is "Signature", not "Inez's signature".** With her name in the fact, "most words shared with the evidence" picked the tray on every unsigned form.
- **Answer details changed:** staff "They run the hall and its loading." (it said "the dock", which matched every Dock B strip), and the fix family's are "Say what must be done differently." / "She corrects this copy herself." / "A fresh draft often comes out better."
- **Miss notes state the cost in minutes** ("Cost: N minutes of my tray time" or "of calls and corrections"), taken from the consequence, so they always agree with the meter.
- **Two exam items got new settings** (`q-complete`: a ferry notice; `q-two-audiences`: a ski lift's sign and shift sheet). Their earlier rewrites still shared runs of 12+ words with the practice bank's `fee-and-hours` and `one-decision-two-audiences` (`lib/claude/associate.ts`). The overlap check now finds none.
- **The room needed no change to `mission-rooms.ts`.** `keyed()` already passes the residents through and forwards `focus`, `zoom` (a getter: 1.4, or 1.15 at the gate) and `drivesResidents`. The desk sends a `look` for every state: the bench, the landing point while a result is read, the page's place in stage 2, the boards during a run, the outbox at 6 p.m., then the gate.
- **The ~400 ms double-click guard is desk-local** (`BenchChoices`). It ignores a pick made within 400 ms of the strip appearing, and any pick after the first.
- **Stage 3 shows the outbox for 2.4 s before Monday morning.** The 6 p.m. state, with Inez signing or on the phone, gets its own beat. Then the crowds and the gate.

## 11. Browser pass (2026-12-06)

Played all three stages at 1440×900 and stage 1–2 on a phone. Fixed in this pass:
- **The STAFF board was hidden.** The market's right-hand stall awning (posts at x 6.06) stood between the camera and the STAFF board. `editions-room.ts` now takes that stall down before batching, as `race-room.ts` does.
- **Room labels collided.** "Back to Claude" sat on the "Talk to Inez" label and Inez's tray on it while she stood there. Now "Back to Claude" stands tall (up 72) and the tray's label hangs below (down 26). On a phone, where the CUT basket is an answer, the tray's label stands up. Fix-family strips turn the camera to the bench's left end (`look: "redo"`), and section strips to a point just right of the bench (`readers`), so the request card and the STAFF board stay in frame on a phone. Measured at 1440×900: no overlaps, nothing off-screen or under the box, on every work and result screen.
- **Results said the wrong thing for a fix by Inez.** "Waiting in Inez's tray" and "it waits there for her" showed when Inez corrected a draft or collected the drafts. Fix-family `inez` now reads "Inez corrects it at her tray" or "Inez collects the drafts".
- **Miss notes repeated the result line.** The fix-family notes, the vendor-draft `both` note and the signed-form `cut` note restated the consequence. Each now gives only the reason and the right move. A cost that was Inez re-checking or tracing reads "of my time", not "of calls and corrections".
- **Rules shortened** (each ≤ 18 words, still ending in the exam term). The signed-form rule no longer repeats its consequence.
- **"6 p.m.." double stops** in the stage 2 destination line, the no-destination `both` consequence and the bulletin tool paper. The destination hint no longer has Inez name herself.
- **Stage 2's skill line read "On the request card: the VENDORS board"**. It now reads "In the room: …".
- **Stage 3's arrivals line overflowed the box sideways** (975 of 958 px). It now lists only the places people stood. When the headline already lists the old request's failures, the old line gives only its minutes.
- Unsigned forms read "None (arrived this morning)", not "None (no signature, arrived this morning)". The readings line is shorter ("2 posted · 1 to Inez").

Measured after the fixes (words in the box below its top row; nothing scrolls at 1440×900):
- Stage 1 work screens: 87–112 words, including the 16-word intro on the first strip and the readings line.
- Stage 1 result screens: 108–153 words.
- Day's end: 244–255 words. The box scrolls at 791/718, because the kit's recap lists a rule per kind.
- Stage 2 pages: 130–171 words, including about 25 words of page tabs.
- Stage 3: before the day, 180 words. Ending: 132 words.

Still open:
- The day's-end recap scrolls on desktop. Stage 2 pages scroll inside the box on a phone (606–726 / 583 px, with the action button pinned).
- On a phone, the city's icon-only "Talk to …" markers sometimes cover a place label while Marta walks. Those markers aren't this desk's.
- A failed Holiday Monday shows no headline. TalkDay renders `headline` only when the day passes.

## 12. Revision 3: two cold critiques (2026-12-06)

As built. `scripts/check-bulletin.cjs` asserts each point marked (checked).
- **Eleven kinds.** `stale-draft` is new: a draft made from last week's tray at 2:00, after this week's arrived at 2:15. The right move is `redo`, so redo is no longer a dead answer. The shared-times section moved into `signed-line` (look "reader"), and the closure variant was dropped, so every kind has one route (check-missions). `big()` swaps in `stale-draft`, still 23 strips.
- **Counter-variants inside families.** signed-line can come from an old paper whose time matches the sheet (→ both). old-line can be a strip that names the sheet but carries an old time, or a form replaced by a later signed form. unsigned-form can be a rival form, or a time from a second signed copy that clashes. dock-note can be gate duty (→ both). They're held back on a kind's first day. Old papers each carry one matching and one stale time, so no single fact decides the time family (checked: no fact above 75%; fix family exempt, its facts are the diagnosis).
- **Proposals are answered.** Every result opens with the speaker's own line ("…, and I was wrong." / "…, and this time I was right.") (checked). Miss notes use the strip's own facts and cost "my tray time" / "Inez’s tray time" / "calls and fixes".
- **late-signed** has a Timing row; hint 1 and the miss note lead with when Inez signs. **no-destination** ends with the old request's own last line (checked).
- **Reader hint 2** no longer contradicts the key. **Dead answers**: each offered route is right on at least 10% of a family's strips (checked).
- **Exam:** retagged q-interview → one-pass, q-review-window → signed-form, q-source → signed-line, q-complete → missing-field. Keys paraphrased with a stem-echo distractor (checked: the key is the top stem overlap on 3 of 16). New q-cited (old-line) and q-restart (stale-draft). New q-handoff stem.
- **Stage 2:** replay opens on the old request with no "Your last choice" tags (desk-local reset). During a run a room tag names where the latest strip landed. After a run, "Read your card as the request Claude gets" shows the six lines as a Project's instructions, with why each held on a clean run.
- **Copy:** the briefing says stage 1 is sorting strips. The orientation now says it too. Counter "Misses that sent people wrong or went out unsigned". redo "Nothing in the request changed, so nothing made the fix stick". Inez has an authored portrait (bun, woman).
- **Re-check (2026-12-07):** a missing-field look-alike (`timed`, slot 2, held back on day 1) shows the same Timing row as a late form ("Claude drafted at 2:00 · Inez signed the sheet on Tuesday"), so a Timing row no longer means "Inez fixes it" (checked). The live bar reads "N of the misses sent people wrong or out unsigned" beside the kit's "N missed". The one-pass redo note no longer implies a redo repeats exactly. Browser: stages 1–3 at 1440×900 and stage 1 on a phone; no console errors.

## Shared edits

Needed outside this mission's files (not made here):
- **`lib/claude/cases/debriefs.ts` market-bulletin** describes a different mission. Proposed text. Observation: "You sorted each strip by its papers: signed times to both boards, stale or unsigned ones to Inez, Dock B to staff only. Then you wrote one request that held on Holiday Monday." Implementation: "The signed sheet is the source Claude is told to use. Audience, signature, timing and destination belong in the request, and Inez's approval is a human step before the outbox." Transfer: "When a draft goes wrong, fix the request rather than redoing it, unless the inputs were stale."
- **Kit, practice questions:** the mission shows two question sets whose progress counts disagree. One name and one counter are needed.
- **Kit, December codes:** codes before Dec 7 show v1.1 with no notice. This is by design (currentGuide), but a one-line "codes change Dec 7" notice would help.
- **Kit, stage-1 minutes:** hand records sum consequence minutes only. runDay adds `routeMinutes.inez` in stages 2–3, so the tray minutes differ between stages.
- **Kit, TalkPlan:** `progress` is never rendered, and there's no slot after a run. The request view sits in a sibling `<details>`. Start="old" shows "Your last choice" with no opt-out (worked around locally).
- **`components/glossary/peek.tsx`:** the "outbox" tooltip opens over the action button. It should open above or to the side.
- **Portrait preload:** the first stage-1 portrait pops in late.
- Earlier observations still stand: no kit double-click guard; city-guide placement overlap; TalkDay has no failing headline; the day's-end recap scrolls.
