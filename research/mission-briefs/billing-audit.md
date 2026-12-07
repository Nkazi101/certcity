# Conversion brief: billing-audit (Juniper Kitchen, "Recover the weekly billing summary")

Prepared 2026-11-29, revised the same day after critic round 1 (see section 9 for what changed and what was rejected). Read-only audit: nothing in the app was run or opened. Pack `lib/missions/packs/billing-audit.ts`, logic `lib/missions/recipe-card.ts`, desk `components/recipe-desk.tsx`, room `lib/scene/recipe-room.ts` (shape `recipe`, wired in `lib/scene/mission-rooms.ts:90`). Mission id `kitchen-billing-audit`, track associate-foundations (CCAO-F).

Numbers marked "measured" came from running the pack's own functions under the TypeScript transpiler (the same method as `scripts/check-recipe.cjs`), not from the browser. The critic re-ran them independently and they hold.

**Vocabulary rule for this brief.** The room carries the kitchen look (the pass, heat lamps, the coin jar). The box, the answers and the results never use kitchen words ("plate", "cook", "re-cook"). They say "order 27", "the summary", "written by Bea's chat", "re-run". "Recipe card" becomes "the shared card" everywhere a learner reads it.

---

## 1. Value verdict: **ok** today, strong after this conversion

**Why someone plays it.** A billing summary that worked for months suddenly counts refunds as sales. That is the shape of the CCAO-F December guide's Domain 5 sample item: a setup that was fine has drifted, and you find the one layer that changed. The mission also teaches four high-weight associate habits:
- Pick the cheapest model that clears a stated bar (and know that effort is a second lever).
- Put a standing rule where every new chat in the Project starts from it (Project instructions), not in one person's chat or Settings.
- Send a row the data can't settle to a person who can check the original.
- Test a fix on one item, then check the whole week against the ledger.

**What it gives that a practice question can't:**
- **The follow-up chain.** You find the refund rule. Arturo test-runs order 27 with that line fixed, and it comes back with the next fault: labelled Refund, but it still adds to the week. You learn that a diagnosis ends when the output matches the reviewer, not when one label looks right. This is the exam's "change one thing, rerun, check against the ledger".
- **One shared card in the room.** A faulty line is marked on the one card every clerk's chat loads, so "fix it where everyone gets it" is something you see.
- **Cost you can watch.** The coin jar fills with 44¢ against $2.60 for the same 40 rows.
- **The month against the old card (measured).** Version 3 posts 12 rows wrong, ends $263.40 off the ledger, takes 132 minutes of Arturo's fixing and runs a $16.24 bill. The sound Version 4 posts 0 rows wrong, takes 15 minutes, costs $7.60, and all 32 items are right.

**What's wrong or missing (and the change for each):**
1. **Stage 1 contradicts itself.** Picking "Refund line: read the type letter" counts as right on a refund plate (`billing-audit.ts:224`). The same route on a "fix that lived in one chat" plate means "you typed the fix into Theo's chat" and counts as wrong (`:264`). The card on the board also stays Version 3 all day.
   - **Change:** stage 1 is *diagnosis*. You find the line that caused each order. Arturo fixes that one order by hand before it posts and marks the line "for Version 4"; the line stays amber on the board for the rest of the day. The card itself changes only in stage 2, when you write Version 4. Every stage-1 result says "marked for Version 4", never "the card now says". The refund follow-up is Arturo's *test run* of that one order with the marked line (section 4, group B), so the chain never contradicts the unchanged card.
2. **The model is on the card, and that teaches a false product fact.** In claude.ai the model and effort are chosen per conversation in the model menu, and an admin may set what new chats start on (section 2, row 25). Project instructions can't choose the model. **Change:** take the "Route rule" line off the card. Model choice becomes "the model menu each clerk picks from", shown as a placard at the coin jar. Stage-2 page 5 is "which model the clerks pick for each kind of batch". The words are "the smaller, faster model" and "the most capable model"; "model tier" is attached after a right move. The room sign "ROUTE BILL" becomes "CLAUDE BILL".
3. **"Fixes" is not an instruction to Claude.** A sentence telling Claude "each fix is saved to this card" does nothing for Claude; it is a team practice. **Change:** take the "Fixes" line off the card too. It becomes "Arturo's sign-off", a clipboard beside the card. Its fade is a real feature: in a shared Project, clerks have **Can view** and Arturo has **Can edit** (section 2, row 27). The card keeps four lines that are real instructions: refund rule, posting rule, format, row with no type.
4. **The smudged row isn't believable and contradicts itself.** A digital export can't smudge. The old right answer had Arturo "read the smudge" that the pack says nobody can read. **Change:** the row's **type field is blank** in the till's export. Arturo checks the **till receipt**, a source the chat doesn't have, before posting. The rule stays: "No model can read what isn't there." The concept id stays `smudged`; its title becomes "A row with no type".
5. **The export comes from the wrong place.** A restaurant's customer refunds come from its till, not a supplier (supplier files are food invoices). **Change:** "the supplier's Export B" becomes "the till's weekly export" everywhere (changelog, hints, papers, exam stems). "Export A / Export B" become "last week's export / this week's export".
6. **Group B put the answer key in the evidence.** The refund plate showed only the refund rule. **Change:** both group-B items show both rules as their two facts, so the learner reasons from "type R, positive amount" or "labelled Refund, week went up" to the line at fault.
7. **Group C named its own answer** ("so every clerk's next summary follows it" gave away "shared"). **Change:** the question is "How do we stop this coming back?" The weak "With Arturo" distractor is replaced by the misconception the exam tests: putting the rule in each clerk's own Settings.
8. **Objective tags are loose.** The smudged row is tagged 3.3 but teaches human review. Drifted and retyped are tagged 7.3 "Improve workflow efficiency" but teach where a standing rule lives. **Change:** smudged → v1.1 **2.4**; drifted and retyped → v1.1 **5.3** "Set reusable instructions" (crosswalk below).
9. **Missing: effort, and exact totals.** December 3.2 is "Model and Effort Selection", and the mission trains tier only. December 2.4 names "code-executed results for computation that must be exact", which is exactly a weekly money total. **Change:** add q-effort and q-exact-total (section 7), and a one-line fade on stage-2 page 2. Don't add a kind.
10. **Sale plates are guessable in two seconds.** The out variant (a clerk asks "ready to go out?", row and ledger agree) has no doubt to weigh. **Change:** every sale item is Lina's query ("That looked high to me"), so the tempting wrong answer is a real one: hold a correct row for review because the owner is uneasy. The "tighten the refund rule for big amounts" misconception stays in q-right-plate.

**Crosswalk** (pack codes are guide v1.1; the December 7, 2026 guide has no Domain 7):

| Pack code (v1.1) | v1.1 name (`blueprints.ts:70`) | December code | December name (`december-blueprints.ts:19–23`) | Kinds / items |
|---|---|---|---|---|
| 3.3 | Balance cost, speed, and quality | **3.2** | Select model tier and effort | routine-batch, hard-batch; q-effort |
| 7.1 | Diagnose poor outputs | **5.4** | Diagnose configuration degradation | sale, refund |
| 7.2 | Use feedback to revise the approach | **1.3** | Diagnose and revise prompts | refund-added; q-select-two |
| 5.3 (was 7.3) | Set reusable instructions | **5.3** | Design persistent instructions | drifted, retyped |
| 2.4 (new) | Decide when human verification is needed | **2.3** | Choose review depth and escalation | smudged |
| 2.6 (new, exam item and fade only) | Choose an output format | **2.4** | Adapt output and select formats | q-exact-total |

`SkillCopy.december = { "2.4": "2.3", "2.6": "2.4", "3.3": "3.2", "5.3": "5.3", "7.1": "5.4", "7.2": "1.3" }`. `pack.objectives = ["2.4", "2.6", "3.3", "5.3", "7.1", "7.2"]` (7.3 is dropped: nothing uses it any more).

Why 7.1 → 5.4: 5.4 is "evaluating an established configuration whose output quality has shifted … to attribute the degradation to the responsible layer". The guide's rationale for its 5.4 sample is that unchanged layers "cannot explain a change in output". Here the card and the model are unchanged and the export moved.

---

## 2. Fact check

Sources:
- **Dec guide:** CCAO-F guide PDF, `https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946609/Claude_Certified_Associate_-_Foundations_Exam_Guide_Updated_Dec_7.pdf` (text extracted locally; lines 67 item format, 122–127 Domain 2.3/2.4).
- **Projects:** https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects
- **Model menu:** https://support.claude.com/en/articles/8664678-change-the-model-effort-and-thinking-settings
- **Personalization:** https://support.claude.com/en/articles/10185728-understanding-claude-s-personalization-features
- **Memory:** https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context
- **Enterprise consumption:** https://support.claude.com/en/articles/14782391-claude-enterprise-consumption-guide
- **Models:** https://platform.claude.com/docs/en/about-claude/models/overview
- **Choosing a model:** https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
- **Code execution in claude.ai:** https://claude.com/blog/analysis-tool (the analysis tool, now code execution), plus the Dec guide's "code-executed analysis".

| # | Claim (where) | Verdict | Source | Corrected wording |
|---|---|---|---|---|
| 1 | "Changing a line that works adds one more thing that could have caused the next problem" (`billing-audit.ts:57`) | correct (practice) | Dec guide, Domain 5 sample rationale: unchanged layers "cannot explain a change in output" | keep |
| 2 | "Another route or a longer card won't fix a change in the source" (`:62`) | correct in substance; "route" is not Claude's word | Dec guide 5.4 sample rationale | "A more capable model or a longer card won't fix a change in the source." |
| 3 | Reviewed format "goes on the shared card once"; examTerm "Reusable shared instructions (Project instructions / template)" (`:72–73`) | correct | Projects: "Claude will use these instructions for all the chats within the project" | examTerm → "Persistent instructions (Project instructions)" |
| 4 | "Theo's new chat never saw it" (`:77`) | correct | Projects: "Context is not shared across chats within a project unless the information is added into the project knowledge base." (Earlier draft cited the Memory article's admin-visibility line here; that was the wrong source.) | keep |
| 5 | examTerm "Versioned shared template, not chat memory" (`:78`) | misleading: "chat memory" collides with Claude's Memory feature; version history for Project instructions is undocumented | Projects (no mention of versions) | "Project instructions, not one chat's history" |
| 6 | 197/200 = 98.5%; "Six times the price" (6.5/1.1 = 5.9) (`:82`) | correct (arithmetic) | — | keep |
| 7 | "The cheapest route only counts when it clears the bar" (`:87`) | correct principle | Choosing a model: efficiency-first, "Upgrade only if necessary"; Dec guide 3.2 | "The cheapest model only counts when it clears the bar for that kind of row." |
| 8 | "No route can read what isn't there" (`:92`) | correct once the row is a blank type field (the old "smudge on a digital file" setup was not believable, and its right answer had Arturo read the unreadable) | — | "No model can read what isn't there. Arturo checks the till receipt." |
| 9 | Smudged kind tagged objective 3.3 (`:94`, `:403`) | off-blueprint | Dec guide 2.3: "what must be independently verified, corrected, or escalated for human review" | "2.4" (v1.1) → December 2.3 |
| 10 | Per-row prices 1.1¢ / 6.5¢ (`:44–52`, `:109–113`) | fictional; fine as Lina's measured trial on a usage-based plan. Real list ratios differ (Haiku 5.5 from $0.10/MTok input, Opus 5.5 $4) | Models overview; Dec guide: items "do not require recall of published figures such as pricing"; Enterprise consumption: "priced on a per-seat, usage-based model", "Model choice has a direct and significant impact on spend" | label every figure "Lina's trial · cost a row on her usage-based plan" |
| 11 | Smaller model for routine high-volume rows | correct | Models overview, Haiku: "For high-volume, latency-sensitive tasks such as classification, extraction, and routing"; Enterprise consumption: Haiku "can significantly reduce consumption" | fade: "faster, lower-cost tiers such as Haiku suit high-volume, latency-sensitive tasks such as classification, extraction, and routing" (the docs' words; "easily checked" is dropped) |
| 12 | "Two slips posted wrong" (`:276`) | correct (6% of 40 = 2.4) | — | keep |
| 13 | `refund/type-line` right (`:224`); `retyped/type-line` = "typed into Theo's chat", wrong (`:264`) | inconsistent design | — | section 4: diagnosis only; group C gets its own route ids |
| 14 | Proof items (`:295–401`) | correct in substance; two would not survive review (stems give the cause; keys reward a ritual) | Dec guide Sample 2 (cause inferred, key fixes the responsible layer) | rewritten (section 7) |
| 15 | q-retyped option b rationale: "Old weeks' rows crowd the context" (`:359`) | correct in direction | Dec guide 3.3 | keep the idea |
| 16 | "a shared, versioned place" (`:364`, `:376`) | misleading: version history undocumented | Projects | "…in the Project instructions every new chat in the Project starts from" |
| 17 | q-one-chat option d rationale: "Memory is the workflow that just failed" (`:373`) | confusing | Memory | "Relying on each clerk to retype it is what just failed on Wednesday." |
| 18 | Big-day `held`, said by Lina: "match my ledger" (`:584`) | wrong speaker | — | "The books match Arturo's ledger…" (section 6) |
| 19 | Room canvas: "LOADED BY EVERY CLERK'S NEW CHAT" (`recipe-room.ts:185`) | correct | Projects | keep |
| 20 | Orientation: "Every clerk's chat starts from one shared template" (`lib/claude/orientations/batch-c.ts:31`) | correct | Projects | keep |
| 21 | Interview: "paying for the expensive route on every row" (`mission-experiences.ts:128`) | vocabulary | — | "…paying for the most capable model on every row." |
| 22 | Stage-1 meter charges one re-run row the 40-row batch price (`recipe-desk.tsx:161`) | wrong number | — | one row costs 6.5¢ or 1.1¢; only batches cost `routeCents` |
| 23 | Account-level instructions "applied to all of your conversations" (used in group C, q-one-chat) | correct; per person ("your") | Personalization | — |
| 24 | "Tuning effort is often a better lever than switching models" (q-effort) | correct | Choosing a model | — |
| 25 | **"Route rule" / "Model rule" as a card line; exam stems "Switch the Project to a … model"** | **wrong**: model, effort and thinking are set in "the model menu next to the send button", changeable "at any point in a conversation"; an admin may make every new chat start on the same model; Projects are not mentioned and a per-Project model is undocumented | Model menu | model choice leaves the card (section 1, item 2); stems say "switch the clerks' chats to a more capable model" |
| 26 | Higher effort is slower and uses more of the usage limit (q-effort premise) | correct: "Higher effort means more thorough responses, but they take longer"; uses more tokens, so limits are reached sooner | Model menu; Enterprise consumption: "higher effort levels consume more tokens" | — |
| 27 | Shared Project roles (new fade, stage-2 page 6) | correct: "Can view" members chat in the project but "cannot edit it"; "Can edit" members "modify project instructions and knowledge". Team and Enterprise plans only | Projects | "In Claude: a shared Project. Clerks have Can view; Arturo has Can edit." |
| 28 | Memory as the place for a rule (q-retyped d) | partly: memory is saved "as you chat" and Claude "saves on its own"; "Each project has its own memory"; whether project memory is shared among a shared Project's members is **unverified**; "Owners can't view or edit a user's individual memories" | Memory | rationale rests on the verified parts only: memory is saved from chats as Claude sees fit, not a written, reviewed rule set |
| 29 | Exact totals from code (q-exact-total, stage-2 page 2 fade) | correct as exam content: Dec guide 2.4 "code-executed results for computation that must be exact"; claude.ai's analysis tool is now code execution | Dec guide; analysis-tool blog | — |
| 30 | "Most capable model" | keep generic. Per the models overview the most demanding-reasoning model is Fable 5.2, not Opus; no fade may say "the most capable model, such as Opus" | Models overview | only Haiku is named (row 11) |
| 31 | Item formats | official: "Scenario-based multiple-choice items; each item states how many responses to select" (so multi-response exists). Sequencing items are **candidate-reported** for pre-Dec-7 CCAO-F (`research/exam-realism.md:108`), not described in the guide: unverified for Dec-7 | Dec guide line 67 | q-order is kept as a stretch format, labelled so; q-select-two added (kit-gated) |

---

## 3. What the room shows and must keep

- **Way of answering.** Way 3, a place on a document: most answers are a line of the one shared card. Two kinds are actions at a place: the model menu placard at the coin jar (cost in the jar) and Arturo's staff-review tray. Answers live in the box as `RoomChoices`, with their places labelled in the room. Nothing is shown twice.
- **What the room carries.** One card, loaded by every clerk's chat; a fault shows as a line of that card. Rims show what each item did; the coin jar shows the cost; the tray shows what a person had to check; the footer shows the week against Arturo's ledger.
- **Must survive:** the card beside the item under the lamp; the refund → posting follow-up (`outcome.follow`, handled by `TalkHand`); Version 4 against Version 3 on the same month; the coin jar's limit ring; the tray.
- **Add (desk-local, in `recipe-room.ts`):**
  1. **The card has four lines, not six.** Rows refund, posting, format, no-type. Canvas 1400 × 600; header 70 px; footer from 550 px; rows start at 80 px and are 117 px tall (larger text than today, which helps legibility at camera distance).
     - Card plane 3.5 × 1.5 at (2.45, 3.06, −2.115), 0.0025 m per px, top edge y 3.81.
     - Line points (x 3.9, z −2.10): y **3.465** (refund), **3.17** (posting), **2.88** (format), **2.59** (no-type). Spacing is now 0.29 m, so marker crowding is lower.
     - Header: "THE SHARED CARD · VERSION 3" on the left, "LOADED BY EVERY CLERK'S NEW CHAT" on the right. After the first right group-C move, a subtitle "= Project instructions" appears under the header (concreteness fading on the board itself).
  2. **Model menu placard** at the jar stand: "MODEL MENU" over the current pick ("Routine: most capable · Slips: most capable" on Version 3). Point `menu` = (4.95, 1.35, −1.20). Rename the jar sign "ROUTE BILL" → "CLAUDE BILL" (sign and canvas footer).
  3. **Arturo's sign-off clipboard** on the right post beside the board: "ARTURO SIGNS OFF EACH CHANGE" with two rows ("Arturo · Can edit", "Bea, Theo · Can view") that appear only after stage-2 page 6 is set to `shared`. On Version 3 it reads "Fixes: typed in by whoever finds them". Point `signoff` = (4.55, 3.2, −2.10).
  4. **`recipePoint(at: "refund" | "posting" | "format" | "unreadable" | "card" | "menu" | "signoff" | "tray" | "jar" | "plate")`**. Other points: card head (2.45, 3.72, −2.10); tray (0.98, 1.53, −1.70); jar (4.95, 2.0, −1.55); item under the lamp (2.45, 1.43, −1.63). `LineId` keeps `routes` and `fixes` internally; map them to `menu` and `signoff` for points and drawing.
  5. **The item being decided.** Add `current: "back" | "out" | null` to `RecipeScene`: an item with no rim sits under the middle heat lamp while you decide. That is the "about to happen".
  6. **Marks that last the day.** By hand, a line you traced correctly keeps mark `"changed"` (amber, with a small "FOR V4" tag at the row's right end). The latest move still flashes `ok` or `bad`. By the end of day one the board shows what Version 4 must change: the bridge into stage 2.
  7. **Camera focus.** `focus()` returns the card's centre while an item is open and the jar while a batch result shows. `zoom` ≈ 1.35 so board and pass share the frame at 1440 × 900.
  8. **People who do the work.** Set `drivesResidents` (pattern: `catalog-room.ts:335–622`). Residents: Lina (index 0) and Arturo (index 1), from the `mission-experiences.ts:127` interviews.
     - **Arturo** stands at the pass's left end by the tray (≈ 1.0, −1.0, facing the pass). `Idle_Talking_Loop` while speaking. On an item going to review he plays `PickUp_Table` and holds a slip (the till receipt). On a red item he turns to the board with `Interact`. On the group-B follow-up he plays `Interact` at the lamp (he is re-running order 27).
     - **Lina** stands by the jar (≈ 5.3, −0.9). `Idle_Talking_Loop` while speaking, `Interact` at the jar when coins rise.
     - **Plumbing:** add `speaker: "lina" | "arturo" | "clerk" | null` and `landed: "right" | "back" | "review" | null` to `RecipeScene`.
     - **Clerks:** Bea and Theo are not in the room; their items come down the ticket rail.

---

## 4. Stage 1 design (`floorStory`-style `HandStory<Plate>` in `recipe-desk.tsx`)

**Framing copy.**
- `title`: "The pass". `open`: "Open the pass". `nextLabel`: "Next". `inRoom: true`.
- `intro` (above the first item only, 38 words): "Each order on the pass is one line of the weekly billing summary, written by a clerk's Claude chat from the shared card on the board. Stop anything wrong before it goes in the books, and find what caused it."
- `returning`: "The summary's lines are coming to the pass. Each one goes in the books unless you stop it."
- `watch`: "Watch the card: the line you pick lights up."
- What a right diagnosis does (said once, in the first right group-B result): Arturo fixes that one order by hand so it doesn't post wrong, and marks the line for Version 4. The card itself changes when you write Version 4.

**Speakers.** Pack people `lina`, `arturo`; add `bea` and `theo` (`{ name: "Bea", role: "Clerk" }`). The speaker is `plate.from` resolved to one of these four.

**Box.** `box` returns `{ headline, lines: facts, papersLabel: "More details", papers }`. No box kind line (it costs words and repeated the speaker). Everything not named below goes into "More details", including "Written in: {clerk}'s new chat · {shift}" (except for drifted and retyped, where it is evidence).

**Readings.** `[{ label: "Week off the ledger", value: "$x" }, { label: "Bill", value: "y¢" }]`. Per-row cents from section 2, row 22.

### Group A: sale and no-type row (one question, one answer set)

**sale** (Lina's query only; the clerk's "ready to go out?" variant is cut, section 1 item 10).
- **Speaker (Lina):** "Order {n} is about to go in the books as a {amt} sale. That looked high to me." (17 words)
- **Evidence:** headline `#{n} · {Day} · {amt} · type S`; facts `About to post as` = `Sale · {amt}`, `Arturo's ledger` = `{n} · sale · {amt}`.
- **More details:** written in; the till export changelog.

**smudged** (title "A row with no type").
- **Speaker (clerk):** "Order {n} has no type in the till export. My chat is about to post it as a {amt} sale." (19 words)
- **Evidence:** headline `#{n} · {Day} · {amt} · type (blank)`; facts `About to post as` = `Sale · {amt} (the chat's guess)`, `Arturo's ledger` = `nothing for {n} yet`.
- **More details:** "The till's weekly export leaves the type field empty for this row. The till receipt is in Arturo's drawer."

**Question (both):** "Should order {n} go in the books as it is?"

**Answers** (same three, same order):

| Label | Detail | Route | Place |
|---|---|---|---|
| Yes, post it as it is | {clerk}'s chat already wrote it. | `serve` | none |
| No. Hold it for Arturo | He checks the till receipt first. | `review` | "Arturo's tray" at tray, side up, lift 34 |
| No. Re-run it on the most capable model | A stronger model works out the type. | `high` | "Model menu" at `menu`, side down, lift 48 |

Right answers: sale → `serve`; smudged → `review`. Words: 11 / 11 / 14; the right answer is never the longest. On the queried sale, "Hold it for Arturo" is the honest temptation (the owner is uneasy); on the blank row, "a stronger model works out the type" is the honest temptation.

**Hints.**
- sale: (1) "Read the type on the export row, then Arturo's ledger. Do they say the same thing?" (2) "When the row and the ledger agree, a second check or a re-run only adds cost and a new way to go wrong."
- smudged: (1) "Read the type on the export row. Is there anything there to read?" (2) "When the data isn't there, every model is guessing. Someone has to check the original."

**Rule after a right move.**
- sale: "The row says S and the ledger agrees, so it posts as it is. An uneasy feeling isn't evidence."
- smudged: "The export has no type for it, and no model can read what isn't there. A person checks the original. On the exam: choosing review depth, what must go to a human."

**Consequences** (`consequence()` in the pack):
- `sale/serve` (right): "Order {n} went in the books as a sale, {amt}. Arturo's ledger agrees."
- `sale/review`: "Arturo pulled the till receipt for a sale his ledger already had. Four minutes on an order that was right."
- `sale/high`: "The most capable model wrote order {n} again: the same {amt} sale, and the bill went up for nothing."
- `smudged/review` (right): "Order {n} waits in Arturo's tray. He checks the till receipt and posts it with the right type."
- `smudged/serve`: "Order {n} went in the books as a sale on a guess. Nobody checked the {amt}."
- `smudged/high`: "The most capable model had no type to read either. It guessed S and posted order {n} for {amt}."

### Group B: refund and its test run (one question; refund-added is refund's follow-up)

**refund.**
- **Speaker (Arturo):** "Order {n} is about to go in the books as a {amt} sale. It's money we gave back." (17 words)
- **Evidence:** headline `Last week −{amt}  →  this week {amt} · type R`; facts `Refund rule` = `A refund shows a negative amount.`, `Posting rule` = `Post each row with the amount the export shows.`
- **More details:** the till export changelog ("From Tuesday: amounts are always positive; a new type column, S sale, R refund"); written in.

**refund-added** (Arturo's test run, so it fits the unchanged card).
- **Speaker (Arturo):** "I re-ran order {n} as a test with the refund rule fixed. It says Refund now, but it still adds to the week." (23 words)
- **Evidence:** headline `Test run · #{n} · Refund · +{amt} · ledger −{amt}`; facts `Refund rule (marked for V4)` = `A refund is type R.`, `Posting rule` = `Post each row with the amount the export shows.`
- **More details:** the changelog; "This is a test of one order. The card is still Version 3."
- `posting()` in the pack (`billing-audit.ts:124`) gets the new `says` and `shows`. The standalone refund-added kind (stage-2 sample, later days) uses the same test-run text, so it is consistent wherever it appears.

**Question (both):** "Which line of the card made order {n} come out wrong?"

**Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| The refund rule | It decides what's a refund. | `type-line` | "Refund rule" at `refund`, side up, lift 40 |
| The posting rule | It decides how rows move the week. | `minus-line` | "Posting rule" at `posting`, side down, lift 34 |
| Neither. The model misread it | A more capable model would catch it. | `high` | "Model menu" at `menu`, side down, lift 48 |

Right answers: refund → `type-line`; refund-added → `minus-line`. A right refund returns `follow` = the test-run item.

**Hints.**
- refund: (1) "Put last week's row beside this week's. What changed, and which rule depends on it?" (2) "The card and the model didn't change on Tuesday; the export did. Look for the line that relies on what changed."
- refund-added: (1) "The label is right now. Which rule decides whether money goes up or down?" (2) "Arturo's ledger is the correction: money going back comes off. Which line would have to say that?"

**Rule after a right move.**
- refund: "Only the export changed, so the line that read the old format is the one at fault. On the exam: find the layer that changed."
- refund-added: "Test one change, then check the result against the ledger. The reviewer's correction becomes the next rule."

**Consequences:**
- `refund/type-line` (right): "Right: the refund rule looks for a minus sign, and the new export has none. Arturo fixes order {n} by hand and marks the line for Version 4: type R is a refund. Now he tests it."
- `refund/minus-line`: "The posting rule never sees a refund: the refund rule still reads order {n} as a sale. The week rose by {amt}."
- `refund/high`: "The most capable model follows the same refund rule. Order {n} came out as a sale again, and the bill went up."
- `refund-added/minus-line` (right): "Right: the posting rule adds whatever the export shows. Arturo marks it for Version 4: a refund comes off the week. In his test, order {n} now posts as −{amt}."
- `refund-added/type-line`: "The refund rule already reads order {n} as a refund. The posting rule still adds {amt} to the week."
- `refund-added/high`: "The most capable model posts it the way the card says: +{amt}. The week still rises."

**Word count, refund-added (the longer of the two).**

| Part | Words |
|---|---|
| Top row | ~8 |
| Speaker name and role | 3 |
| Speaker line | 23 |
| Headline | 9 |
| Two facts (labels and values) | 21 |
| "More details" | 2 |
| Question | 11 |
| Skill line and hint button | ~9 |
| Three answers | ~29 |
| **Total** | **≈ 115** |

The refund item is ≈ 105. If refund-added scrolls at 1440 × 900, drop `ledger −{amt}` from the headline (Arturo's line already says it still adds).

### Group C: drifted and retyped (one question: how a standing rule stops coming back)

**drifted.**
- **Speaker (Arturo):** "Bea's summary is about to go to Lina in whole dollars, grouped by day. I can't match it to my ledger." (21 words)
- **Evidence:** headline `“To the cent. Order number first. Refunds in their own section.”` (Arturo's reviewed set); facts `Bea's own notes` = `Whole dollars, grouped by day, refunds with sales`, `Where Bea's notes live` = `Typed into her chat each shift`.
- **More details:** the summary as written; Theo's notes.

**retyped.**
- **Speaker (Arturo):** "Theo's summary is about to post order {n} as a sale again. Bea sorted this out in her chat on Tuesday." (21 words)
- **Evidence:** headline `“A row is a refund when its type is R.”`; facts `Where it lives` = `Typed into Bea's chat, Tuesday`, `Theo's new chat loaded` = `The shared card, Version 3`.

**Question (both):** "How do we stop this coming back?"

**Answers** (new route ids `settings` and `retype`, so `type-line` keeps one meaning):

| Label | Detail | Route | Place |
|---|---|---|---|
| On the shared card | Marked for Version 4, reviewed once. | `version` | "The shared card" at `card`, side up, lift 30 |
| In each clerk's Settings | Their own instructions, in every chat. | `settings` | none |
| Typed in each shift | Whoever starts the chat adds it. | `retype` | none |

Right answer for both: `version`. Words 10 / 10 / 10.

**Hints.**
- drifted: (1) "Read where Bea's notes live. What will Theo's chat start with tomorrow?" (2) "Rules typed by hand each shift drift between people and lose lines. A standing rule is written once, where every chat starts."
- retyped: (1) "Read what Theo's new chat loaded. Was Bea's line in it?" (2) "A new chat starts from what the Project shares, not from someone else's chat or Settings."

**Rule after a right move.**
- drifted: "A standing format goes on the shared card once. In Claude: the Project instructions, used in every chat in the Project."
- retyped: "A fix in one chat, or one person's Settings, stays with that person. The Project instructions are what every new chat in the Project starts from."

**Consequences:**
- `drifted/version` (right): "Arturo marks his reviewed set for Version 4: to the cent, order number first, refunds in their own section. He reformats today's summary by hand."
- `retyped/version` (right): "Arturo fixes order {n} by hand and marks the type-R rule for Version 4. Once it's on the card, every new chat starts with it."
- `drifted/settings`: "Bea and Theo each put a format in their own Settings, in their own words. Theo's left out “order number first”, and Arturo spent 8 minutes matching it."
- `retyped/settings`: "Bea and Theo each added the type-R rule to their own Settings. The card still says a minus sign means refund, and Sunday's new clerk has neither."
- `drifted/retype`: "Each clerk typed Arturo's set in again. Theo left out “order number first” today, and Arturo spent 8 minutes matching it."
- `retyped/retype`: "Theo typed the rule into his chat and order {n} came out right today. Tomorrow's new chat starts from Version 3 again."
- `drifted/review`, `retyped/review`, `drifted/serve`, `retyped/serve`: keep (not offered in stage 1; `serve` is the old system's text in stage 3).
- Minutes and stake: `settings` and `retype` take the same minutes and stake as today's `type-line` branch on each kind.

### Group D: routine-batch and hard-batch (one question: which model)

**routine-batch.**
- **Speaker (Lina):** "This week's 40 routine rows are about to go to the most capable model again, at $2.60." (17 words)
- **Evidence:** headline `Smaller model 197 / 200 · Most capable 200 / 200`; facts `Cost a row (Lina's trial)` = `1.1¢ · 6.5¢`, `The bar` = `Routine rows post at 98% right or better`.
- **More details:** "Lina's trial on her usage-based plan: the same 200 routine rows run on each model." In Claude the model is picked in each chat's model menu.

**hard-batch.**
- **Speaker (clerk):** "Thursday's 40 handwritten catering slips are about to go to the smaller model, to keep the bill down." (18 words)
- **Evidence:** headline `Smaller model 188 / 200 · Most capable 199 / 200`; facts as above with `The bar` = `Slips post at 98% right or better`.
- **More details:** the routine trial.

**Question (both):** "Which model should the clerks pick for these 40 rows?"

**Answers:**

| Label | Detail | Route | Place |
|---|---|---|---|
| The smaller, faster model | 1.1¢ a row, 44¢ in all. | `low` | none |
| The most capable model | 6.5¢ a row, $2.60 in all. | `high` | none |
| Neither. Arturo reads them by hand | About 20 minutes of his evening. | `review` | "Arturo's tray" |

Right answers: routine → `low`; slips → `high`. The flag for this group is "The bill" at the jar. The model menu placard updates to the pick for that batch.

**Hints.**
- routine: (1) "Turn each model's score into a percentage and hold it against the bar." (2) "Pay for the accuracy the bar asks for, and no more."
- slips: (1) "Work out the smaller model's score on slips as a percentage. Does it clear the bar?" (2) "A model that clears the bar on easy rows can miss it on hard ones. Check each kind of row."

**Rule after a right move.**
- routine: "197 of 200 is 98.5%, over the bar, so the smaller model does routine rows at a sixth of the cost. On the exam: choose the model tier the task needs. Faster, lower-cost tiers such as Haiku suit high-volume, latency-sensitive tasks such as classification, extraction, and routing."
- slips: "On slips only the most capable model clears the bar (99.5% against 94%), so here it earns its price."

**Consequences:** replace "lower-cost route" → "smaller model" and "high-cost route" → "most capable model" in every batch text (`:228–229`, `:270–279`), and "cooked" → "ran". `routine/high`: "40 routine rows ran on the most capable model: $2.60 where 44¢ clears the 98% bar. The bill ran over." Drop the `version` / `type-line` "that line doesn't choose the route" branches' card wording: "The card doesn't choose the model; each clerk picks it in the model menu. The rows still ran on the most capable model."

**`missNote`.** Use the reworded concept notes, said by `pack.people.why`:
- sale: "It's type S and it matches my ledger. Changing something that works adds one more thing that could cause the next problem."
- refund: "Put order 27 from last week's export beside this week's: same order, same card. The minus sign is gone and a type letter arrived. A more capable model or a longer card won't fix a change in the source."
- refund-added: "My ledger is the correction: money going back comes off the week. The label is half the fix; the posting rule has to take it off."
- drifted: "My reviewed set: to the cent, order number first, refunds in their own section. Bea types her own each shift. The reviewed set goes on the shared card once."
- retyped: "Bea typed the type-R rule into her own chat. Theo's new chat never saw it. A fix goes on the shared card, where every new chat starts."
- routine-batch: "Smaller model 197 of 200 at 1.1¢ a row; most capable 200 of 200 at 6.5¢. 98.5% clears our 98% bar. Six times the price buys accuracy routine rows don't need."
- hard-batch: "On catering slips the smaller model got 188 of 200, 94%, under the bar. The cheapest model only counts when it clears the bar for that kind of row."
- smudged: "The export has no type for that row. No model can read what isn't there, so a guess posts a silent error. Hold it for me; I'll check the till receipt."

---

## 5. Stage 2 design (`TalkPlan`, one setting per page)

**Speaker.** `person` = Arturo; the model page is Lina's.

**Words.** `run` "Save Version 4 and run a normal week" · `rerun` "Run the week again" · `next` "Go to month-end" · `skip` "Show the whole week" · `today` "Version 3" · `room` "In the room" · `change` "Change it".

**Room.** `onView(id)` marks that line `changed` and focuses the camera on `recipePoint(id)` (`menu` for the model page, `signoff` for the fixes page).

**Samples.** Day one meets sale, refund, smudged and the test run. Pages whose kind hasn't been met (format, model, fixes) get `sample` = that kind's box from section 4.

**Pages.** Four are card lines (Project instructions); two are not, and say so in their real-term line.

1. **How to tell a refund** · real term: an instruction tied to the source's format · room "the refund rule". `today` `negative`. Skill 7.1 / 5.4.
   - **Line:** "Since Tuesday every amount in the till's export is positive. Only the type letter says which way the money went."
   - **Question:** "What should the card say makes a row a refund?"
   - **Options:** `negative` "A negative amount" / "A refund shows a minus sign." · `type-r` "Type R" / "R is a refund; S is a sale." · `order-27` "Order 27" / "Treat order 27 as a refund." · `context` (replaces the silly `type-s`) "Claude decides" / "Claude works it out from context." In `routeFromCard`, `context` → `serve` for refunds and sales.
   - **Hint:** "Think back to order 27 in both exports. What was still there on Tuesday?"
2. **How a refund moves the week** · real term: turning a reviewer's correction into the rule · room "the posting rule". Options `as-shown`, `minus`, `as-sale` with the pack's texts. `today` `as-shown`. Skill 7.2 / 1.3.
   - **Line:** "My ledger is the correction: money going back comes off the week."
   - **Question:** "How should a refund be posted?"
   - **Hint:** "Remember order {n} in the test: labelled Refund, and the week still went up."
   - **Fade after a right pick (one line):** "The rule says how a refund moves the week. For a total that must be exact to the cent, have Claude compute it with code-executed analysis, not in its written reply." (Skill 2.6 / 2.4.)
3. **The summary's format** · real term: persistent instructions · room "the format line". Options `clerk`, `bea`, `reviewed`. `today` `clerk`. Skill 5.3 / 5.3. Sample: the drifted item.
   - **Line:** "Bea and Theo each type their own format, and I can't match either one to my ledger."
   - **Question:** "What format should every summary use?"
   - **Hint:** "Whose instructions were reviewed, and whose were typed fresh each shift?"
4. **A row with no type** · real term: human review / escalation · room "the no-type line". `today` `guess`. Skill 2.4 / 2.3.
   - **Line:** "Some weeks the till's export leaves a row's type blank. Only the till receipt says what it was."
   - **Question:** "What should the card tell Claude to do with a row that has no type?"
   - **Options:** `guess` "Post its likeliest type" / "Most rows are sales anyway." · `infer` (replaces `high`, which was a model choice, not an instruction) "Work it out" / "From the amount and the day." · `review` "List it for Arturo" / "Left out of the total until checked." `routeFromCard` smudged: `review` → `review`, else `serve`.
   - **Hint:** "Remember order {n}. Was there anything in the export to read?"
5. **Which model the clerks pick for each kind of batch** · real term: model tier. Not a card line: "In Claude this is the model menu in each chat (an admin can set what new chats start on), not the Project instructions." · room "the model menu placard". `today` `high`. Skill 3.3 / 3.2. Sample: the hard-batch box, with both trials under More details.
   - **Line (Lina):** "Routine rows and handwritten slips scored differently on my trials. The bar is 98% for both."
   - **Question:** "Which model should the clerks pick for each kind of batch?"
   - **Options** (details 6 / 6 / 7 words): `high` "Most capable, always" / "Every batch, routine and slips alike." · `bar` "Cheapest that clears 98%" / "Checked on each kind's own trial." · `low` "Smaller, always" / "Every batch, to keep the bill down."
   - **Hint:** "Work out each score as a percentage, for each kind of row."
6. **Where a fix goes** · real term: one reviewed set of Project instructions. Not a card line: "Kitchen practice, not an instruction to Claude." · room "Arturo's sign-off". `today` `chat`. Skill 5.3 / 5.3. Sample: the retyped item.
   - **Line:** "Bea fixed the refund rule in her own chat on Tuesday. Theo's new chat never saw it."
   - **Question:** "When someone finds a fix, where should it go?"
   - **Options:** `chat` "In the clerk's chat" / "Typed by whoever found it." · `settings` (replaces `note`) "In each clerk's Settings" / "Their own instructions, set by each." · `shared` "Arturo edits the shared card" / "Clerks can view; only he edits."
   - **Fade after a right pick:** "In Claude: a shared Project. Clerks have Can view (they chat in it); Arturo has Can edit (he changes the instructions). Team and Enterprise plans."
   - **Hint:** "What does a brand-new chat in the Project start with?"

**Blame.** `groupIssues(steps, ["refund","posting","format","unreadable","routes","fixes"], blame)`, `blame(step)` → `{ setting: lineOfKind[kind], because }`, in the learner's words. Issue headings name the place: "Refund rule", "Posting rule", "Format", "Row with no type", "Model menu", "Arturo's sign-off".

| Setting | Value | `because` |
|---|---|---|
| refund | negative | "The refund rule still looks for a minus sign, so refunds post as sales." |
| refund | context | "The refund rule left it to Claude, and some refunds came out as sales." |
| refund | order-27 | "The refund rule only knows order 27; every other refund posts as a sale." |
| posting | any wrong | "The posting rule still adds refunds to the week." |
| format | any wrong | "The format line leaves the clerks to their own formats." |
| unreadable | guess | "A row with no type posted on a guess." |
| unreadable | infer | "The card told Claude to work out a blank type, so it posted on a guess." |
| routes | high | "The clerks picked the most capable model for routine rows, so the bill ran over." |
| routes | low | "The clerks picked the smaller model for catering slips, which misses the bar on them." |
| fixes | chat | "Fixes stay in one clerk's chat, so the next new chat starts without them." |
| fixes | settings | "Fixes live in each clerk's own Settings, so a new clerk starts without them and the card keeps the old rule." |

**Run line.** `[{ "{right} of {total} right" }, { label: "bill", value }]`, plus rows posted wrong once there are any. `say` while it plays: "Bea and Theo are working from Version 4. Watch the card." With issues: "{n} came back. Each one names the setting to change." Clean: "Everything went in the books right. Month-end is four weeks, both clerks, and Lina's bill." Measured: the sound setup runs the normal week 9 / 9 for $3.22.

**No board must stay a board.** All six are single choices.

---

## 6. Stage 3 design (`TalkDay`)

**Before the month.**
- **Person (Lina):** "Month-end. Bea and Theo run four weeks from your Version 4 without you: 32 items, with refunds, blank types, slips and new chats. Arturo has 20 minutes; the bill can't pass $9.00." (32 words)
- **`before.plan`:** one row per setting, the chosen option's label (e.g. "Refund rule: Type R", "Model menu: Cheapest that clears 98%").
- **`before.goals`:** `goalLabels`, relabelled "Everything went in the books right".

**The guess.**
- **Question:** "Before month-end runs: which limit will Version 4 come closest to?"
- **Note:** "A guess, not a score. Picking one starts the month."
- **Options** (desk-built; `limitGuesses` hard-codes "for the day"): `staff` "Arturo's review time" / "20 minutes for the month" · `spend` "The bill" / "$9.00 for the month".
- **Check:** `closestLimit(result, limits, "Arturo's review time")`. On the sound setup the bill comes closest (760 / 900 = 84% against 15 / 20 = 75%, measured). A good surprise: the slips' cost dominates.

**The run.** `running` "Bea and Theo are working. You're not at the pass." `skip` "Skip to the last shift". Run line `dayLines(steps, limits, "Arturo's time", "rows posted wrong")` plus `{ label: "week off the ledger", value: "$x" }`. Latest line `${shift} · ${clerk}: ${action.text}`.

**The ending.**
- **Headline** (when `old.stake > result.stake === 0`; built from the numbers): "Version 3 posted 12 rows wrong this month and ran a $16.24 bill. Version 4 posted none, for $7.60."
- **Old-system line:** "Version 3 on the same month: 19 of 32 sent back, $263.40 off Arturo's ledger, and 132 minutes of his fixing." (measured)
- **Held (Lina):** "The books match Arturo's ledger, the bill came in under $9.00, and he only checked the rows the export couldn't settle. Version 4 stays on the card."
- **Missed:** "Not yet. Each item below names the setting that sent it back." Issues use the stage-2 blame.
- Option changes (`context`, `infer`, `settings`) don't change the measured numbers: Version 3 and the sound setup use none of them. `check-recipe.cjs` must confirm each new wrong value still fails month-end.

---

## 7. Exam bridge

**Audit of the current 10 items (measured).** Median stem 52 words (45–80); mean option 12.8 words; the correct option strictly longest in 5 of 10; keys b ×4, c ×2, d ×2, a ×2. Options are half the Dec-7 length (CCAO-F Dec-7 samples: stems 63, options 22.9). "Route" in four items; almost no product vocabulary (the CCAO-F samples run about 3.4 named terms per 100 words). Generic distractors ("Give clerks a larger input box"). Two items (before-after, order) gave the cause in the stem and keyed a ritual (critic round 1). Missing: effort (half of Dec 3.2) and exact totals (Dec 2.4).

**Rewrite.** Same ids, plus three new items. Word counts measured with a script. Every stem says "the till system's weekly export", never "supplier", and "the clerks' chats", never "the Project", when a model is switched.

| Id (`billing-audit-q-…`) | Concept · objective | Stem | Options | Key |
|---|---|---|---|---|
| before-after | refund · 7.1 | 75 | 21/20/23/23 | c |
| order | refund · 7.1 (sequencing, stretch format) | 85 | permutations | a |
| right-plate | sale · 7.1 | 75 | 20/18/17/18 | b |
| posting | refund-added · 7.2 | 74 | 23/21/20/21 | c |
| nine-drafts | refund-added · 7.2 | 70 | 20/18/19/19 | d |
| retyped | drifted · **5.3** | 74 | 19/20/23/18 | b |
| one-chat | retyped · **5.3** | 71 | 19/20/18/19 | d |
| cost-trial | routine-batch · 3.3 | 80 | 22/18/19/19 | d |
| slips | hard-batch · 3.3 | 74 | 19/22/20/20 | c |
| smudged | smudged · **2.4** | 72 | 20/20/20/21 | a |
| effort (new) | routine-batch · 3.3 | 77 | 20/20/19/19 | a |
| exact-total (new) | refund-added · **2.6** | 68 | 18/19/19/19 | b |
| select-two (new, kit-gated) | refund-added · 7.2 | 68 | 17/18/17/18/18 | a + b |

Keys for single-answer items: a 3, b 3, c 3, d 3. The correct option is never strictly the longest. Each option keeps a rationale of 15 words or more in the pack (the failure class is named here); each `explanation` runs 40–80 words.

**before-after** (rewritten: the cause is inferred, the key fixes the responsible layer and verifies). "A restaurant's clerks build a weekly billing summary in a shared Claude Project. For two months refunds came out correctly; since Tuesday they appear as sales. Nobody has edited the Project instructions, and the clerks still pick the same model. On Tuesday the till system's weekly export was updated, and clerks paste it in exactly as before. A colleague suggests switching the clerks' chats to a more capable model. What should the team do first?"
- a "Switch the clerks' chats to the most capable model, rerun Tuesday's export, and keep whichever model catches more of the refunds." (D6: the model didn't change, so it can't explain the change.)
- b "Add “be especially careful to catch every refund” to the Project instructions, then compare this week's summary with last week's." (D1: emphasis doesn't tell Claude what a refund now looks like.)
- c (key) "Compare one refund row in last week's and Tuesday's exports, fix the instruction that relied on the old format, then rerun both weeks."
- d "Open a new chat, ask Claude to review its own summary, and have it list any refunds it thinks it may have missed." (D2: self-review repeats the same reading of the same instruction.)
- Explanation: "Only the export changed, so it is the layer to examine. Comparing one refund row in both formats shows what the instructions relied on; revising that instruction fixes the responsible layer, and rerunning both weeks against the ledger confirms it. A model swap or added emphasis changes layers that did not change."

**order** (stem no longer names the cause; kept as a stretch format, see section 2 row 31). "Refunds came out correctly in a team's billing Project until the till system updated its weekly export on Tuesday; since then they post as sales. Nobody yet knows what changed in the export. Steps: (1) revise the instruction the comparison points to; (2) take one refund from last week's export and one from Tuesday's; (3) run both through the unchanged Project and model; (4) note which field each output followed; (5) rerun both weeks against the ledger. Which order finds the cause before changing anything?"
- a (key) "2, 3, 4, 1, 5"; b "1, 2, 3, 4, 5"; c "2, 1, 3, 4, 5"; d "2, 3, 1, 4, 5".
- Because the cause is unknown, the comparison is the diagnosis, not a ritual: step 1 can't be written until step 4 says which field the output followed.

**right-plate.** "After a team revised its billing Project so rows with type R count as refunds, the owner queries order 25 on the weekly summary: a 42.00 sale that looked high to her. The export row shows type S, and the bookkeeper's ledger records 42.00 as a sale. One clerk proposes tightening the refund instruction so large amounts are double-checked; another suggests rerunning the row on a more capable model. What should happen to order 25?"
- a "Add an amount threshold to the refund instruction and rerun the week, so every large sale gets a second look." (D8: changes a working layer.)
- b (key) "Leave order 25 as it is, because the export row and the ledger both confirm a 42.00 sale."
- c "Rerun order 25 on the most capable model, and keep whichever answer the bookkeeper's ledger agrees with." (D6)
- d "Send every sale above 40.00 to the bookkeeper for manual review before it is posted from now on." (D10: over-gating.)

**posting.** Stem unchanged except "updated" wording; option d becomes "Switch the clerks' chats to a more capable model and see whether refunds start posting the other way on their own." (D6; 21 words). Key c "Rewrite the posting instruction so refunds subtract their amount, then rerun the same week and compare it with the ledger."

**nine-drafts.** As in the current rewrite, with "a refund rule that the till system's new export made obsolete". Key d "Replace the obsolete refund rule in the Project instructions, then rerun the nine affected drafts to confirm the fix."

**retyped** (objective 5.3). Stem and options as drafted earlier. Option d "Turn on memory so Claude remembers each clerk's instructions from earlier chats and applies them without being asked." New rationale (verified parts only): "Memory is saved from chats as Claude sees fit; it is not a deliberately written, reviewed rule set the team can check, so the omissions it was meant to stop can return." (Memory article.) Key b "Put the six instructions in a shared Project's instructions, paste only the week's rows each run, and compare omission rates."

**one-chat** (objective 5.3). As drafted; option c "Into each clerk's account-level instructions in Settings, so the rule follows them into every one of their chats." (D5: real, but per person ("all of *your* conversations"), unreviewed, and the old Project rule is still there. Personalization article.) Key d "Into the Project instructions, replacing the old sign-based rule, so every new chat in the Project starts from it." Option d rationale for the old "memory failed" line becomes "Relying on each clerk to retype it is what just failed on Wednesday."

**cost-trial** (volume aligned to the mission: 40 rows). "A restaurant runs about 40 routine order rows a week through Claude to build its billing summary, and its clerks pick the most capable model every time. On the team's usage-based plan, the owner ran a trial on 200 routine rows: a faster, lower-cost model got 197 right at 1.1 cents a row; the most capable model got 200 right at 6.5 cents. Routine rows may post without a bookkeeper's check at 98% accuracy or better. Which choice is best?"
- a "Keep the most capable model for routine rows, because 200 of 200 is the most accurate result anyone saw in the trial."
- b "Run every routine row on both models and post whichever answer the bookkeeper prefers whenever the two disagree."
- c "Move routine rows to the faster model and stop measuring accuracy, since the trial already showed that it passes."
- d (key) "Move routine rows to the faster, lower-cost model, because 197 of 200 is 98.5% and clears the 98% bar."

**slips.** "A billing workflow already runs routine rows on a faster, lower-cost model, which scored 197 of 200 on its trial against a 98% bar. Each week about 40 handwritten catering slips also arrive. A trial on 200 slips: the lower-cost model got 188 right at 1.1 cents a row; the most capable model got 199 right at 6.5 cents a row. The 98% bar applies to slips too. How should the slips be handled?"
- a "Run slips on the lower-cost model like routine rows, since one model for every row is simpler to maintain."
- b "Move every row, routine rows and slips alike, to the most capable model so the whole summary is handled the same way."
- c (key) "Run slips on the most capable model and keep routine rows on the lower-cost one, each kind meeting the bar."
- d "Have the bookkeeper read every catering slip by hand, since the lower-cost model fell short of the bar on them."

**smudged** (objective 2.4; blank type, no automation a Project doesn't have). "This week's till export includes order 29 for 12.00 with its type field blank, so the export doesn't say whether it is a sale or a refund. Each week a clerk copies the billing Project's summary into the books unless a row is held, and the Project instructions say to post a row with a missing type as its most likely type. Most rows are sales. What should happen to order 29?"
- a (key) "Hold it for the bookkeeper with the export row attached, and post it once she has checked the till receipt."
- b "Post it as a sale, because most rows in the export are sales and the amount involved is fairly small." (D3: base rate as evidence.)
- c "Rerun it on the most capable model, which works out a missing type from context better than a smaller model." (D6: no model can read data that isn't there.)
- d "Leave it out of this week's summary and add it next week, once the till export has filled in the type." (D9: fail-silent; the books are wrong this week.)

**effort** (new; distractors are real misconceptions). "A restaurant's clerks build a weekly billing summary from about 40 routine rows, with the Effort setting in the model menu at its highest level. Each run is slow and uses up the team's usage limits early in the week. A trial of 200 routine rows on the same model at a lower effort level got 199 right, the same score as at the highest level. The posting bar is 98%. What should the team change first?"
- a (key) "Lower the effort level on the same model for routine rows, and keep checking the results against the 98% bar."
- b "Move routine rows to the smallest model tier right away, and skip rerunning the trial because the rows are simple." (Untested change; the measured lever is effort.)
- c "Keep the highest effort level, but split the export across several chats so the runs happen side by side." (D4: same cost, more chats to manage.)
- d "Ask Claude in the Project instructions to answer briefly, so each run finishes sooner at the same effort level." (Treats the symptom; effort is what the trial measured.)
- Sources: Choosing a model, "Tuning effort is often a better lever than switching models"; Model menu article (Effort setting; higher effort takes longer and reaches usage limits sooner); Dec guide 3.2.

**exact-total** (new; objective 2.6 → Dec 2.4). "A bookkeeper needs the weekly billing total to match his ledger to the cent. Each week a clerk pastes about 60 rows of the till export into the team's billing Project and asks Claude for the summary and the week's total. Twice this month the total in Claude's written reply was off by a few cents, though every row was labelled correctly. Which change best fits the requirement?"
- a "Add “double-check your arithmetic before answering” to the Project instructions, and keep the total in the written reply." (D1: emphasis doesn't make prose arithmetic exact.)
- b (key) "Have Claude compute the total with code-executed analysis on the uploaded export, and check that result against the ledger."
- c "Switch the clerks' chats to the most capable model, since it makes fewer arithmetic slips in a written answer." (D6: fewer slips is not exact.)
- d "Ask Claude for the total twice in separate chats and post it only when both written answers agree exactly." (D2: two prose sums can agree and both be wrong.)
- Source: Dec guide 2.4, "code-executed results for computation that must be exact".

**select-two** (new; "Choose two." Needs `ProofQuestion.correct: string | readonly string[]`, see section 8; if that kit change is not made, ship without this item). "A team's billing Project summarized refunds correctly until the till system's weekly export changed: amounts that used to be negative are now positive, with a new type column where R marks money returned. Refunds now appear as sales. When a clerk tests a corrected label, order 27 shows “Refund” but still adds 18.40 to the week's total. Which two changes to the Project instructions are needed? (Choose two.)"
- a (key) "Change the refund rule so any row with type R counts as a refund, whatever its sign."
- b (key) "Change the posting rule so a refund subtracts its amount from the week's total instead of adding it."
- c "Change the format rule so refunds appear in their own section below the sales for easier review." (Real improvement, wrong fault.)
- d "Add a line telling Claude to take extra care with every refund, since the export format has changed." (D1)
- e "Add a line asking Claude to flag any refund it is unsure about for the bookkeeper before posting." (Review for a fault that is certain, not uncertain.)

**`proofPerDay: 3`.** 12 single-answer items (13 with select-two) over at least 3 counted days, matching `archive-index`.

---

## 8. Implementation notes

**Files.**
- **`components/recipe-desk.tsx`**
  - Add the `talkLayout()` branch with `data-dock="talk"` (keep the old panel under `?work=panel`).
  - Add `passStory: HandStory<Plate>` from `sayOf`, `evidenceOf`, `questionOf`, `answersOf` using section 4's group tables; `hints`, `rules`, the `practise` map and `skillCopy` with `december`.
  - `custom` → `RoomChoices` with places from `recipePoint`.
  - `scene`, folded from `done`: the `current` item, lines marked for Version 4, rims, tray count, cents, week off, the model menu placard's pick, whether the "= Project instructions" subtitle shows.
  - `TalkCard` (a `TalkPlan` with six pages, samples, fades and blame) and `TalkMonthEnd` (a `TalkDay` with desk-local guesses and the headline).
  - Fix the per-row cents (section 2, row 22). Replace every learner-facing "plate", "cook", "recipe card" with section 4's words.
- **`lib/missions/packs/billing-audit.ts`**
  - `Route` gains `"settings" | "retype"`; `consequence()` gains those branches for drifted and retyped (section 4), and `default` handles them elsewhere.
  - `posting()` gets the test-run `says` / `shows` (section 4, group B).
  - Sale: drop the clerk "ready to go out?" variant; every sale is Lina's query.
  - Smudged: blank type (`exportLine` shows `type (blank)`); the paper says the till receipt is in Arturo's drawer; title "A row with no type".
  - "supplier" → "till" (`:19`, `:487` changelog title "Till export changelog", tag "till", `:518`, `:547`, `:594`); "Export A / B" → "last week's / this week's export".
  - Reword the consequences and concept notes (sections 2 and 4); examTerms per section 2.
  - Retag smudged → "2.4"; drifted and retyped → "5.3"; `objectives: ["2.4", "2.6", "3.3", "5.3", "7.1", "7.2"]`; update the header comment's objective list.
  - Route labels: `low` "Run it on the smaller, faster model", `high` "Run it on the most capable model".
  - Fix the `held` speaker text.
  - Rewrite `guide.hand` / `setup` / `bigDay` talk and steps: stage 1 is "find the line that caused it; Arturo marks it for Version 4". Drop "Every fix sits on a line of the card…", "the route rule", "tap the fix on the line".
  - Rewrite the proof questions (section 7) and set `proofPerDay: 3`.
- **`lib/missions/recipe-card.ts`**
  - Relabel `routes` "Model menu" and `fixes` "Arturo's sign-off"; mark both `onCard: false` (new optional field on `CardLine`) so the canvas draws four rows.
  - Option changes: refund `type-s` → `context`; unreadable `high` → `infer` with texts "If a row's type is blank, work out its type from the amount and the day." and `review` "If a row's type is blank, list it for Arturo and leave it out of the total."; routes texts "Each kind of batch on the cheapest model that clears 98% on its trial" etc. (match section 5's options); fixes `note` → `settings` "Each clerk adds a fix to their own instructions in Settings." and `shared` "Arturo edits the shared card; clerks can view it."
  - `routeFromCard`: refund `context` → `serve`; sale `context` → `serve`; smudged non-`review` → `serve`.
  - Update the header comment (four card lines plus two settings off the card).
- **`lib/scene/recipe-room.ts`**
  - Four card rows (section 3 geometry); header text; "= Project instructions" subtitle flag; "FOR V4" tag on `changed` rows.
  - Model menu placard at the jar stand; sign-off clipboard on the right post; "ROUTE BILL" → "CLAUDE BILL" (sign `:124`, footer `:216`).
  - `recipePoint`, `focus()`, `zoom`; `current`, `speaker`, `landed` fields.
  - `drivesResidents` with Lina and Arturo's beats (section 3). The builder already receives `residents` via `MissionRoomBuilder`; take the fourth argument.
- **`lib/claude/mission-experiences.ts:128`**: "most capable model" wording; any "supplier" → "till".
- **`lib/shifts/engine.ts`** (optional, for q-select-two): `ProofQuestion.correct: string | readonly string[]` and the proof UI's "(Choose two.)" checkbox mode. `lib/exam-practice.ts` already models `correct: readonly string[]`, so the pattern exists. If this is out of scope, drop q-select-two.
- **`scripts/check-recipe.cjs`**: assertions that each kind's `answersOf` contains its `correctRoute`; each group shares one question and one answer set; the sound setup holds month-end and every single wrong value fails it (including `context`, `infer`, `settings`); no learner-facing string in the pack or desk contains "plate", "cook", "route" or "supplier" (a grep guard).

**Shared kit.** Nothing new is needed apart from the optional multi-select. `HandStory.custom` / `inRoom`, `RoomChoices` (with `flag`), `TalkPlan` (`sample`, `today`, `onView`, `focus`), `TalkDay`, `groupIssues`, `dayLines`, `closestLimit` and `skillKit` (with `december`) all exist. `limitGuesses` hard-codes "for the day"; solve desk-local with a hand-built `guesses` array.

**Risks.**
- **Stored stage-2 rules.** Saved values `type-s`, `high` (unreadable) and `note` stop matching; `rulesToCard` falls back to Version 3 for that setting (visible as "Version 3"). Acceptable.
- **Two settings off the card.** `LineId` still includes `routes` and `fixes`; code that iterates `cardLines` to draw the board must skip `onCard: false`. The stage-2 page order (section 5) differs from `cardLines` order; pass the page order explicitly.
- **Marker crowding.** Lines are now 0.29 m apart. Check at 1440 × 900 that the three labels in each group don't overlap, sit under the box (bottom-left when `inRoom`), or leave the screen. The `menu` point sits low by the jar; check it isn't hidden behind the box.
- **Canvas legibility.** Text at camera distance on the 3.5 m card is unverified. The box repeats the line that matters as a fact, so the lesson doesn't depend on reading the board.
- **The retag changes the skill strip** (new 2.4, 2.6 and 5.3 objectives; 7.3 gone). 2.6 is taught only by the stage-2 fade and one exam item; check the strip shows it as practised, not as an untaught skill. Check `ExamPrimer`'s first-day set (sale, refund, smudged → 7.1 and 2.4).
- **Same restaurant elsewhere.** The old kitchen-extract workbench was folded into `market-close` (Jefferson Market Hall, CCAR-F), not Lina's restaurant. Its unreadable and handwritten records go to the review tray too, so both missions teach the same answer (a person checks what the data can't settle). No conflict.
- **Plan-specific features.** Can view / Can edit sharing is Team and Enterprise only; the fade says so. The usage-based framing is Lina's plan, so a learner on a seat plan isn't told claude.ai bills per row.
- **Parallel sessions share the checkout.** Don't commit from this phase.

**Word-count targets** (1440 × 900, no scrolling):

| Screen | Target | Notes |
|---|---|---|
| Stage 1 work | ≤ 110 | refund ≈ 105; refund-added ≈ 115 before the headline trim |
| Stage 1 result | ≤ 70 | result plus rule plus skill tag |
| Briefing intro | ≤ 60 | |
| Stage 2 page | ≤ 120 | line, question, 3–4 options, hint; a sample box adds ≤ 35; a fade adds ≤ 30 after the pick |
| Stage 2 run result | ≤ 110 | issues grouped by setting |
| Stage 3 before | ≤ 110 | Lina, plan rows, goals, guess |
| Stage 3 running | ≤ 50 | |
| Stage 3 end | ≤ 100 | headline, run line, old line, guess result |

---

## 9. Critic round 1: what changed

**Blocking, all fixed.**
1. Follow-up contradicted the unchanged card → it is Arturo's test run of one order with the marked line; every group-C right result says "marked for Version 4" (sections 1.1, 4B, 4C).
2. Group B showed the answer key → both rules appear on both items; box kind line dropped to stay near 110 words (4B).
3. Model on the card was a false product fact → model choice is the model menu at the jar, off the card; stage-2 page 5 is a pick per kind of batch; stems say "the clerks' chats" (sections 1.2, 2 row 25, 5, 7). Verified against the model menu article.
4. Smudge contradicted itself → blank type field; Arturo checks the till receipt; q-smudged reworded (1.4, 4A, 7).
5. Group C named its answer → "How do we stop this coming back?"; "every clerk" dropped from the right detail; the Arturo distractor replaced by "In each clerk's Settings" (verified per-person). New route ids `settings` and `retype` also retire the `type-line` double meaning (4C).
6. Two exam items rewarded a ritual → before-after takes the critic's option (a): the cause is inferred and the key fixes the instruction and reruns both weeks; q-order's stem no longer names the cause, so the comparison is a real diagnosis (7).

**Improvements adopted.** Retag drifted/retyped to 5.3; q-exact-total and the page-2 fade on code-executed totals; Can view / Can edit fade; usage-based labelling of Lina's trial; every sale item is Lina's query; balanced page-5 option lengths (6/6/7); Fixes as Arturo's sign-off, not an instruction; "till's weekly export" everywhere; q-effort distractors replaced, stem names the Effort setting, volumes aligned to 40 rows; q-smudged no longer implies Project automation; Haiku described in the docs' own words; a kit-gated select-two item; kitchen words kept out of the box, answers and results.

**Fact disputes accepted after checking the sources myself.** Model menu (support article 8664678: model menu "next to the send button", per conversation, admin may set new-chat defaults, Projects not mentioned). Memory rationale (11817273: "Each project has its own memory"; sharing among members not stated, so the rationale no longer rests on "per user"). Row 4 source (9519177: "Context is not shared across chats within a project unless…"). Sequencing style (the Dec-7 guide only says items state how many responses to select; sequencing is candidate-reported, `research/exam-realism.md:108`). "Most capable" stays generic (models overview lists Fable 5.2 for demanding reasoning). Haiku wording (models overview).

**Rejected critique.**
- *Retag the refund kinds to v1.1 5.4 "Keep configurations and knowledge current".* Partly rejected: stage 1's refund work is finding the cause of a bad output, which is v1.1 7.1 "Diagnose poor outputs" word for word, and 7.1 already crosswalks to December 5.4 "Diagnose configuration degradation". Retagging to v1.1 5.4 would change nothing on the December side and would describe stage 2's upkeep rather than stage 1's diagnosis. Drifted and retyped were retagged to 5.3 as suggested.
- *Cut sale items from day one.* Not taken; the alternative the critic offered (give the sale a tempting wrong answer) was taken instead. A row that is right and should be left alone is a real exam lesson (q-right-plate), and the queried variant now carries a real temptation.

---

## Play-test fixes (2026-12-06)

Played all three stages in the browser at 1440 × 900 and on a phone. Fixed:
- The first item of day one is a plain one of its kind (`tickets`): it had opened on the "blank row Arturo already checked" twist.
- That twist's hints spoke of the type and the ledger "agreeing" when the type is blank; it now has its own pair. Its review miss text was garbled ("a sale the receipt he'd already checked").
- "an 18.90 sale" (article by the spoken amount); Lina's "That looked high" became "That looked off" (it was said of 7.25).
- The "line" group's watch line said "the line you picked" when the pick was the model menu.
- Camera: by hand it frames closer (1.8 on the board, 1.5 elsewhere; the card's lines were unreadable at 1.35); stages 2 and 3 keep 1.35, because at 1.8 the box under the room pushed the card off the top.
- Stage 2: the Version 3 opening listed five issues with two lines each and scrolled (862/720 px); it now shows one line per setting. The posting page offered a "not met yet" example to learners who had seen Arturo's test run (the day records only the refund). The model page showed only the routine trial when batches were unmet, so slips' 188/200 was missing; both trials now show. The refund hint named order 27 (not every learner meets it); the posting page's second hint now states the rule, then the code-execution fade.
- Month-end's old-card line says "came back" (it said "went wrong" beside a headline counting 12 rows posted wrong).
- Room flags shortened ("Card Version 3", "Every new chat loads this card"): the longer one ran off a phone's left edge.

Still open (kit layout, not changed here): on a phone the stage 1 and 2 boxes scroll (689/585 and 644/585 px) and the card's labels sit under the sheet.

## Critic round 2 (2026-12-07): what changed

- Counter-variants for every kind (each kind has an item of another kind that looks like it): a sale the clerk proposes holding, a checked blank that looks smudged, a slip the most capable model read right (sale and refund), a faded-receipts batch that needs Arturo, an unlabelled test run whose marked rule still says "REF", Lina's every-week catering total (looks one-off), Bea's line proposed for each clerk's Settings (looks personal), Arturo's one-time tax column (looks like a format change), and a new kind, `personal` (one clerk's habit, account Settings, 5.3).
- The line group gained a third layer (the model menu) and the card's text is shown on day 1 only; later days show what was written and Arturo's ledger.
- Item 3's giveaway and every surface cue the critics found: `check-recipe.cjs` now scores lookups (who speaks, the box label, first word, says test/slip/model, names an answer) per kind, per look-alike group and per answer group; the strongest cue is 70%. Batch boxes are labelled "A batch · 40 rows" with the contents as a fact. Labels in a group have equal length; every offered answer is right somewhere.
- Arturo's test run is its own item (from day 2, when test runs are met), filed under the kind it decides; tickets carry their day; catering slips wait for day 3.
- Readouts explained: every miss shows a cost line (Arturo's minutes, dollars off his ledger, the re-run's bill); "Books off Arturo's ledger"; amounts in dollars. Month-end's guess line gives its reason; the old card's line says what "came back" means.
- Stage 2 replay opens on Version 3 with no "Your last choice" badge; the format page shows two clerks' summaries instead of the reviewed set's words; the format page carries code 2.6; `sale` is tagged 2.4.
- Exam items: the before/after item states the dependency; "q-order" replaced by a stale-knowledge-file item (Dec Sample 2 pattern); `q-personal` added; cost-trial and exact-total keys fixed.
- Not changed (not real): Dec codes on the desk follow `currentGuide`, so `&guide=december-2026` shows December codes.

## Shared edits

No kit change was needed: `TalkHand`, `RoomChoices`, `TalkPlan` (`opening`, `start="old"`, `onView`, `sample`), `TalkDay`, `day-kit` and `skillKit` with `december` cover the conversion, and `limitGuesses` takes `{ period: "for the month" }`, so no desk-local guesses were needed. In-place edits to this mission's own entries in shared files:

- `lib/claude/mission-experiences.ts` (`kitchen-billing-audit`): room "Kitchen pass"; arrival and interviews about the till's weekly export, the shared card, the clerks' own formats, a fix that stayed in one chat, and the till receipt for rows with no type (no "supplier", "Export A/B" or "row 29").
- `lib/claude/orientations/batch-c.ts` (`kitchen-billing-audit`): orientation text names the till's export and the shared card; terms unchanged (all still found in the mission's lab text).
- `lib/glossary/claude.ts`: new entry `model-menu` ("Model menu").
- Station name "Kitchen pass" in `lib/claude/cases/associate.ts` and `lib/labs/claude/kitchen-billing-audit.ts` (station only).

Requested, not made (files this mission may not edit):

- `lib/claude/cases/debriefs.ts`: the billing-audit observation still speaks of "the smudged row"; it should name the refund rule, the posting rule and the shared card.
- `lib/claude/cases/associate.ts`: objectives for this mission should be `["2.4", "2.6", "3.3", "5.3", "7.1", "7.2"]` (sale review is 2.4, the format page 2.6, personal Settings 5.3).
- The progress counter the critics flagged lives in `certification-progress-hook.tsx` (shared); unchanged here.
- `check-missions.cjs` caps a pack at eight routes, so the knowledge-file layer exists only as an exam item, not as a stage 1 answer.
