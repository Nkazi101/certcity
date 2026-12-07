# Conversion brief: activity-kit ("Build an activity kit for the library")

Mission `library-activity-kit`, track associate-foundations (CCAO-F), shape `kit`. Desk `components/kit-table-desk.tsx`, logic `lib/missions/kit-table.ts`, pack `lib/missions/packs/activity-kit.ts`, room `lib/scene/kit-room.ts` (registered as `kit` in `lib/scene/mission-rooms.ts:92`). Local URL: `/?pathway=associate-foundations&mission=library-activity-kit`.

Written 2026-11-29 from a read of the pack, desk, logic, room, the shared kit (`components/missions/*`), the reference desks (night-watch, handover-binder, catalog) and `research/mission-map.md`. Nothing was run in the browser. The baseline day numbers in §6 come from running the pack's own `runDay` with `soundRules` and `replacedRules` in Node (the same code as `scripts/check-kit-table.cjs`). **Revised the same day after a critic pass**; the revision log is §9.

---

## 1. Value verdict: **ok** (strong after conversion)

### What it trains

| Pack code (guide before Dec 7) | Pack objective name | December 7 guide code | December objective name | Kinds that train it |
|---|---|---|---|---|
| 1.4 | Adapt prompts to the type of work | **1.2** | Decompose and sequence work (the lesson's "match the prompting strategy to the kind of work") | `idea`, `unvoted-ids` |
| 2.6 | Choose an output format | **2.4** | Adapt output and select formats | `approved`, `json-ids`, `locked-plan`, `text-list` (today one kind, `wrong-format`; see the split below) |
| 3.2 | Distinguish model families | **3.2** | Select model tier **and effort** | `routine`, `written-notes` (new), `conflicts` |
| 3.4 | Manage context and memory | **3.3** | Manage context and memory | `dated-note`, `chat-handoff` |

Crosswalk for `SkillCopy.december`: `{ "1.4": "1.2", "2.6": "2.4", "3.2": "3.2", "3.4": "3.3" }`. The December names are from `lib/claude/december-blueprints.ts:15-24`. The mapping of 1.4 to 1.2 rests on the repo's December lesson 1.2 (`lib/claude/lessons/associate-foundations.ts:88-121`), which carries "prompting-strategy differences by task type" (generative vs extraction). The December PDF could not be machine-read in this session (compressed streams), so the crosswalk is taken from the repo's lessons, which cite that guide.

That gives four objectives across three of the six December domains, through one coherent place. It is the only associate mission that puts "a list that parses isn't a list that was approved" in front of the learner as a green lamp on a wrong program.

### What a learner gets that a practice question does not
- **Shape and content as two separate checks, seen.** The catalog loader lights **green** on `["P-18","R-31"]` and the catalog screen shows "R-31 Rooftop astronomy · NOT VOTED". A practice question can say "valid JSON isn't approved content". The room shows the moment it happens.
- **The same content, different readers.** The same plan is right as an editable doc for librarians and wrong as a PDF. The same two IDs are right as `["P-18","S-26"]` and rejected as "P-18, S-26". The red "REJECTED ×1: not a JSON array" banner is the consequence.
- **Three dials, each right once.** The reader boards in the room carry last month's trial for three kinds of batch. Ticked-box forms: plain Quick meets the bar. Forms with written notes: Quick falls short, and turning up its effort dial closes the gap for half Deep's cost. Records that disagree: only Deep meets it. The learner has to decide which kind of batch is in front of them before the boards answer anything. That is the December 3.2 skill (tier **and** effort), and the docs' advice that "Tuning effort is often a better lever than switching models" [C] is something the learner sees win, and sees fail.
- **What a fresh chat starts from.** The stage 3 ending: a parent asks next week's chat "Which events are confirmed?" and it answers from the envelope alone. For last summer's way it says "Rooftop astronomy is on this summer's calendar."

### What is missing or weak (and the change for each)
1. **Seven moves on every piece** (`kit-table-desk.tsx:80-91`, `Places`). Four unrelated decisions share one answer list, so most options are plainly irrelevant. *Change:* four questions, one per kind of piece, three answers each (§4). The answers stay places in the room (`RoomChoices`).
2. **Day 1 is trivial for the catalog.** `unlockOrder` (`activity-kit.ts:521`) gives day 1 only `json-ids`, so "load it" is always right, and the mission's own headline (last year's unvoted idea in the catalog) is not met until day 3. *Change:* each question arrives with its whole contrasting set on one day (§4.6).
3. **`wrong-format` is two kinds.** One variant is meant for the kit (PDF or screenshot), the other for the loader (plain text, a sentence, bullets). In stage 1 they belong to different questions. In stage 2 there is no single page for them, and `replacedRoute` already splits them by `meant`. *Change:* split the concept into `locked-plan` (meant kit) and `text-list` (meant catalog), both 2.6.
4. **Half of all "right" catalog lists leave out an approved program.** `pieceFor("json-ids")` (`activity-kit.ts:171`) picks from `[[P-18,S-26],[S-26,P-18],["P-18"],["S-26"]][pick % 4]`, and `tickets()` draws `pick` from 0 to 11, so half the stage 1 `json-ids` pieces hold one program. "Load it" is scored right on `["S-26"]`, and `rightText` says "every ID is in the signed minutes", while the catalog screen says the board approved two. A careful learner who notices Paper Bridges missing is marked wrong. *Change:* `json-ids` variants are only the full approved set, in either order: `[[...approvedIds], [...approvedIds].reverse()][pick % 2]`. No partial-list kind is added: "a list that leaves out an approved program" is a third content check that the mission doesn't teach anywhere else, and adding it would make the catalog question four-way.
5. **A safety-relevant record is taught as fast-tier work.** `routineBatches` (`activity-kit.ts:133`) includes "allergy notes" (and "photo-permission forms"), and Quick at 18/20 is scored right for them. Two mistagged allergy notes in twenty can put a child's note in the wrong session. December 2.3 "Choose review depth and escalation" and domain 6 put records like these under human review whatever the model tier, so a strict CCAO-F author would mark that lesson wrong. *Change:* reader batches hold only low-stakes paperwork. `routineBatches` = sign-up forms (boxes ticked), craft-supply requests, reading-log sheets, room-booking requests. Nothing medical, allergy, consent or photo-permission ever becomes a reader batch (§4.3, §8 check).
6. **Effort is absent, but December 3.2 is "Select model tier *and effort*".** *Change:* add the route `effort` ("Quick, more effort": the same model with its effort setting turned up) **and a batch kind where it is the right answer**, `written-notes` (forms whose answers are in parents' and volunteers' own words). Trial: Quick 13/20, Quick with more effort 18/20 in 18 s at 3¢, Deep 18/20 in 24 s at 6¢. Effort also appears, and loses, on ticked-box forms (same score as plain Quick, slower) and on records that disagree (6/10, below the 8 needed). Each of the three answers wins once.
7. **"A fresh chat knows only what's in the envelope" is stated as a general rule** (`activity-kit.ts:113`). With memory and chat search, a user's own new chat can draw on past chats (§2 #9). It is true here only because next week's team works on their own accounts. *Change:* say so in the speaker line and every note and hint, scoped to "their new chat, on their own accounts". Fade toward the December 3.3 answer for shared reference material: the team Project's knowledge.
8. **`idea` is the weakest kind.** Its card says "Proposed after the vote", so it is a filing decision, and its 1.4 tag is a stretch. Keep it: it is the contrast that makes `unvoted-ids` and the stake meaningful. It shares the staff-kit question with real plans, so the learner has to read "Made from" to tell them apart. Its "Back to Claude" answer gets a real consequence: Claude turns the idea into a polished plan that now looks approved.
9. **Exam questions are short** (median stem 52 words, mean option 14.3), one item (`q-json`) has code-only options of 1 to 4 words, and three concepts (`json-ids` after the rewrite, `locked-plan`, the new `written-notes`) would have no proof item. *Change:* §7.
10. **The study-guide placement disagrees with the mission.** `lib/claude/curriculum/city-guide.ts:15` places December lessons 4.3, 5.3 and 5.4 at this mission. It trains 1.2, 2.4, 3.2 and 3.3. Flag this to whoever owns the placements. 2.4 is placed at market-bulletin and 3.2 at kitchen-billing-audit, so placements may be meant to be exclusive. Don't change it blind.
11. **Generic goal label.** `goalLabels` (`lib/missions/kit.ts:198-200`) prints "Every colleague got the right reply" for this mission, where nobody is replied to. *Change:* optional `day.allGoal` (§8). Copy: "Every piece reached someone who can use it".

---

## 2. Fact check

Sources fetched 2026-11-29:
- [A] https://support.claude.com/en/articles/9487310 (artifacts, Docs)
- [M] https://support.claude.com/en/articles/11817273 (chat search and memory)
- [C] https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
- [EF] https://platform.claude.com/docs/en/build-with-claude/effort (API effort)
- [E] https://support.claude.com/en/articles/8664678 (model, effort, thinking in claude.ai)
- [X] https://support.claude.com/en/articles/8606394 (context window)
- [F] https://support.claude.com/en/articles/12111783 (code execution and file creation)
- [P] https://support.claude.com/en/articles/9517075 (Projects)
- [V] https://support.claude.com/en/articles/9519189-manage-project-visibility-and-sharing
- [S] https://support.claude.com/en/articles/16762496-share-a-chat-with-specific-people
- [H] https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations

| # | Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|---|
| 1 | Staff kit = "An editable Artifact librarians adapt and run sessions from" | `activity-kit.ts:66`, `:78`, `:615`; `kit-table.ts:17` | **Imprecise.** You edit directly ("type in a doc, edit a slide") only in artifacts made from a template; other artifacts change by asking Claude. Docs are "Living documents you write with Claude and your team in real time" and "export to Word, PDF, Markdown, and Google Docs". The page doesn't say who can edit a shared artifact, so don't claim staff share edit rights through it. | [A] | Form fact: "Editable doc". Route hint: "An editable doc staff can change: a Claude doc, or a Word file." Concept note: "Librarians change the steps before every session, so a voted plan goes to them as an editable doc (a Claude doc, or a Word file)." |
| 2 | Quick = "the smaller, faster model"; Deep = "the more capable, slower one" | `activity-kit.ts:70-71`; `kit-table.ts:21-22`; `kit-room.ts:7` | **Correct** as tiers. Haiku is listed for "The lowest latency and price"; capability-first for "Complex reasoning tasks", "Tasks requiring nuanced understanding". | [C] | Fade after a right move: "Quick is a faster, lower-cost tier (like Haiku); Deep a more capable one (like Opus)." Don't name model versions in the mission; they change. |
| 3 | "When the faster model meets the bar, use it" | `activity-kit.ts:103`, `:298` | **Correct.** "Start efficiency-first … Upgrade only if necessary for specific capability gaps"; best for "High-volume, straightforward tasks". | [C] | none |
| 4 | "The harder slice goes to the more capable model, even though it's slower" | `activity-kit.ts:108` | **Correct.** | [C] | Add: "…after the trial shows the faster one falls short, even with more effort." |
| 5 | (New) "Quick, more effort" = the same model at a higher effort setting | to add (§4.3) | **Correct.** Effort "trades intelligence for latency and cost within a single model"; "Tuning effort is often a better lever than switching models" [C]. In the API, "Claude Haiku 5.5 supports all five effort levels, and `medium` is the default", and its guidance is to "Use `high` for knowledge work, longer agent tasks, and strict instruction following" [EF]. In claude.ai the effort selector is listed for Haiku 5.5 with Low, Medium, High, Extra high, Max; higher effort answers "take longer and use more tokens" [E]. (The earlier "unverified" mark on Haiku's claude.ai levels is resolved.) | [C], [EF], [E] | Say "a higher effort setting", never a level name. |
| 5a | (Correction) the earlier label "Quick, thinking harder" and "Thinking harder is a higher effort setting" | brief only | **Wrong model of the controls.** In claude.ai, "Thinking and effort are separate settings, and you can use any combination of the two"; for complex tasks, "raise the effort level, turn on thinking, or both" [E]. In the API, effort affects "all tokens", including thinking "when active", and "works with or without thinking" [EF]. | [E], [EF] | Label "Quick, more effort"; fade to "a higher effort setting on the same model". Never call it thinking. |
| 6 | Catalog loader takes "a JSON array of program ID strings" | `activity-kit.ts:88`, `:585` | Scenario contract (fictional). Teaching structured data for import is **correct** per the repo's 2.4 lesson. claude.ai has no schema enforcement, so the control is "ask for the exact shape, then check it parses". Claude can write and run code in a sandbox [F]. | [F]; lesson `associate-foundations.ts:281-317` | none |
| 7 | "Valid JSON isn't approved content … Ask Claude to pull the IDs from the signed minutes alone" | `activity-kit.ts:98`, `:297` | **Correct.** Instruct Claude to use only the provided documents; extract quotes first; verify each claim. | [H] | none |
| 8 | "Separate ideation from extraction" (examTerm, objective 1.4) | `activity-kit.ts:84` | **Correct** as a strategy-by-task-type point (generative vs extraction in the 1.2 lesson table). Weakly 1.4; see §1. | lesson `associate-foundations.ts:107-113` | examTerm: "Brainstorm and extract in separate prompts" |
| 9 | "A fresh chat knows only what's in the envelope" | `activity-kit.ts:113`; `kit-table.ts:72`; `kit-table-desk.tsx:42` comment | **Overgeneralized.** Chat search is "enabled by default" on paid plans once rolled out, and "Memory is on by default for Free, Pro, Max, and Ultra plans", so a user's own new chat can draw on past chats. It holds here only because next week's team uses their own accounts. | [M] | "Next week's team works on their own accounts, so our chats and memory don't reach their new chat. It knows only what you hand it." (Memory is described as your memory from your chats [M]; that it never reaches another person's account is consistent with the page but not stated in so many words.) |
| 10 | examTerm "Context window: what a new chat starts with" | `activity-kit.ts:119` | **Misleading term.** The context window is how much Claude can hold in one conversation. The skill here is "summarize and restart". | [X]; lesson 3.3 | "Summarize the verified decisions and restart" |
| 11 | "The whole chat brings the brainstorming along, so next week's chat repeats ideas nobody approved" | `activity-kit.ts:118`, `:359`; `kit-table.ts:74-78` | **Plausible behaviour, framed as a risk.** The docs don't promise it; the lesson's "Summarize and restart … drop the noise" supports leaving drafts behind. | lesson 3.3 | Keep, phrased as what happened this time ("told a parent"), never as a rule that it always will. |
| 12 | Handoff note: "opens a new chat with no access to this one" | `activity-kit.ts:591` | **Correct** as a scenario constraint. | [M] | Scope it: "on their own accounts, in a new chat that can't see this one". |
| 13 | (New, right-rule copy and Exemplar B) Shared confirmed facts can live in a Project's knowledge | §4.4, §7 | **Correct with conditions.** Project files are used "for your individual chats within that project" [P]. Project sharing exists only on Team and Enterprise [P][V]. "Can view" members "chat within the project, but cannot edit it"; "Can edit" members "can modify project instructions and knowledge" [V]. "Chats within a project are not shared by default" [V]. "Each project has its own memory" [M]; whether it is shared between members is not stated, so make no claim. The new projects beta says "Every thread starts with the project's files, repositories, instructions, and memory" [P], so any stem must place the old chat **outside** the Project. | [P], [V], [M] | Exemplar B states: Team plan, the author can edit the Project, the successor is invited, the old chats sat outside the Project. |
| 14 | (New answer) "Share today's chat with them" | §4.4, §7 q-whole-chat | **Correct as a near miss.** Invited people "can view a snapshot of the chat" but "can't reply, copy it into their own account, or continue the conversation"; "Sharing with specific people is available on all plans". | [S] | Consequence: "They got a view-only copy of today's chat. They can't continue it, so their new chat still started with nothing, and they read the old brainstorming." |
| 15 | "Librarians can't edit a PDF or a screenshot" | `activity-kit.ts:93` | Correct in practice, and not a Claude claim. | none | none |
| 16 | Proof `q-formats` option b: "a JSON list of session IDs checked with code execution" | `activity-kit.ts:419` | **Correct.** Code execution can "write and run code" [F]. | [F] | none |
| 17 | Proof `q-whole-chat` rationale c and explanation: "A fresh chat starts with an empty context" / "A new chat knows only what you give it" | `activity-kit.ts:504-507` | **Overgeneralized** (see #9). | [M] | Rewritten in §7: "Her new chat, on her own account, can't see the old one…" |
| 18 | Proof `q-routine` / `q-conflicts` / `q-both`: choose per workload from measured results | `activity-kit.ts:450-485` | **Correct.** | [C] | none |
| 19 | (New, Exemplar A rationale) max effort adds cost for small gains | §7 | **Correct.** "On most workloads `max` adds significant cost for relatively small quality gains" (Opus 4.7 guidance); at `max` the model "runs slower and costs more than at `xhigh`, often for only a small gain" (Fable 5.2). | [EF] | Say "often adds cost for little gain"; never "always". |
| 20 | (New, effort-right item) a prompt asking a low-effort model to "read carefully" | §7 q-effort option c | **Nuance.** [EF] says that if you must keep effort low you can "add targeted guidance", so the rationale must not say instructions never help; it says the trial measured a setting that clears the bar and the instruction is untested. | [EF] | as written in §7 |
| 21 | Orientation terms include "point-of-sale", "triages", "CSV", "database" | `lib/claude/orientations/batch-c.ts:24-28` | **Off-mission** glossary terms. | none | Remove them. Add "effort", "model tier", "Project knowledge". |
| 22 | `json-ids` `rightText` "every ID is in the signed minutes" on `["S-26"]` | `activity-kit.ts:171`, `:295` | **Content accuracy gap**: marks a catalog that omits an approved program as correct. | scenario | Fixed by §1 #4. |
| 23 | Allergy notes as a fast-tier routine batch | `activity-kit.ts:133` | **Harmful lesson** (not a Claude fact): safety-relevant records belong under human review (December 2.3, domain 6). | `december-blueprints.ts:20,23` | Fixed by §1 #5. |

No wrong statements about Claude remain in the design. #1, #5a, #9, #10, #17, #22 and #23 are the corrections to make.

---

## 3. What the room shows and must keep

**Its way of answering.** The mission map files it under way 2 (one vocabulary of moves for every item). After conversion it is **a place on the table**: each answer is a container, reader or screen that physically exists in the room (STAFF KIT box, IDEAS tray, NEXT WEEK envelope, BACK TO CLAUDE laptop, CATALOG LOADER, QUICK, Quick's EFFORT DIAL, DEEP, next week's screen). Use `RoomChoices`: the answers live in the box, a label is pinned on each answer's place in the room, and "On the pile" flags where the piece comes from. Nothing is shown twice.

**What the room carries of the lesson (keep all of it):**
- The loader's lamp and screen: green with a red "✕ R-31 Rooftop astronomy · NOT VOTED" row for a valid list with an unvoted ID; red with "REJECTED ×n: not a JSON array" for text. This is the lesson's central image.
- The kit box's cards: a red flag waving on an unvoted card, grey for an unusable one.
- **The reader boards carry the trial** (new). Each board lists last month's trial for the three kinds of batch, one line each, and highlights the line for the batch it just read:
  - Quick: "Ticked boxes 18/20 · 12 s" · "Written notes 13/20" · "Records that disagree 4/10"
  - Effort dial plate (on the Quick machine): "Ticked boxes 18/20 · 18 s" · "Written notes 18/20 · 18 s" · "Records that disagree 6/10"
  - Deep: "Ticked boxes 18/20 · 24 s" · "Written notes 18/20 · 24 s" · "Records that disagree 9/10"
  After a run, the board's verdict line keeps today's words: "Meets the minimum", "Below the minimum", "Same score, slower".
- **An effort dial on the Quick machine** (new). A round dial with a needle beside Quick's intake slot. When the effort route is chosen the needle sweeps up before the batch feeds in, and the machine runs visibly longer. This is where the "Quick, more effort" answer acts, so its label pins to the dial, not to the machine.
- The envelope's sheets: green for the dated note, red for stale content, a tall red sheet for the whole chat.
- The next-week desk: parent and child, a team member, the "New chat" screen with "Which events are confirmed?" and the answer, and a lamp in green, red or amber. The desk and screen are always built (`kit-room.ts:174-182`); only the visitors wait for stage 3. **New:** for the "Share today's chat" answer the token flies to that screen, which shows a grey "View-only copy of today's chat · can't continue it" over an empty "New chat".
- The token flying pile → place, or pile → laptop → pile for "Back to Claude" (the redraft chain).

**What must survive the conversion:**
- The redraft chain. A right "Back to Claude" brings Claude's new draft back to the same person (`outcome.follow`; TalkHand already supports it).
- The parent's question as stage 3's ending.
- Green-on-wrong: the lamp must stay green for `unvoted-ids` sent to the catalog. Don't "fix" it to red.

**Framing changes.** `kit-room.ts:10-11` says "The panel docks on the left". Layout A's box sits at the bottom (bottom-left when `inRoom`).
- Export `kitPoint(spot: Spot, lift = .35): [x, y, z]` from `spotAt`. Add spots `dial` (on the Quick machine, about `quickAt.x - .42, 1.05, quickAt.z + .3`) and `screen` (next week's screen, `nextAt.x, 1.2, nextAt.z - .1`).
- Add `focus` and `zoom` to the returned room, as `watch-room.ts:343-344` does. Focus follows a new `KitScene.look?: Spot`, which the desk sets per question: `box` for the staff-kit question, `loader` for the catalog question, the midpoint of `quick` and `deep` for batches (zoom tighter, about 2.0, so the boards are legible), the midpoint of `envelope` and `screen` for the handoff. During the result, focus moves to the token's last stop. At the end of stage 3, focus moves to `nextAt`.
- Check at 1440×900 that the next-week desk at (4.7, 3.05) is not under the box. If it is, move `nextAt` to about (3.6, 1.2). This now matters in stage 1 too (the share answer acts there).

**People acting the work** (the room ignores its residents today: `buildKitRoom(kit, scene, room)` takes no `residents`):
- Accept `residents` (Maya, Reese) and set `drivesResidents: true`.
- While a piece is in hand, Maya stands at the pile (0, z −1.3) facing the table. On a move she turns toward the destination.
- Reese stands by the loader for the catalog question and between the readers for batches. For an effort move he reaches to the dial as the needle turns. When the loader lamp lights, he turns to its screen. On a harm token he steps back half a pace and looks at the screen.
- On a "Back to Claude" move, Maya steps to the laptop and back with the token.
- At stage 3's end both turn to the next-week desk.
- Copy the walk and turn approach from the catalog room (`lib/scene/catalog-room.ts`, the only room that scripts its people).

---

## 4. Stage 1 design (`TalkHand` with a `HandStory`)

### Shared shape
- `title`: "The prep table". `open`: "Lay out today's pile". `nextLabel`: "Next piece". `next`: "Write the packing list".
- `intro`: "Everything Claude made today is about to go somewhere. You decide whether it's ready, and for whom." (17 words)
- `returning`: "More of Claude's work is on the table. Each piece goes where its reader can use it, or back to Claude."
- `conceptOf`: `piece.kind`.
- `speaker`: per group below. Name, role and portrait come from `pack.people.why(kind)` (Reese for 1.4 and 3.2, Maya for the others). The person who brought the piece (Jonah, Ana) is named inside the line, never as the speaker.
- `box`: `{ kind, headline, lines: facts, papersLabel: "More details", papers: [{ title: "The piece", text: body }, ...pack.context] }`. The fact labels are identical within a group, so they never tell the kinds apart.
- `inRoom: true`; `custom` renders `RoomChoices` with `flag={{ label: "On the pile", at: kitPoint("pile") }}`.
- `watch`: "Watch the table to see where it landed."
- Answer order rotates with the piece's pick index (as night-watch swaps by `variant`), so the right answer isn't always first.
- `readings`: "{n} unvoted out" (bad) when the stake is above 0.
- `scene`: fold `done` into `Packed[]` with `packedOf`, then `tableOf`. The token comes from the last done move (`pathFor(route)`, `toneOf`). `pile` = entries not yet done. `chat` = `freshChat(envelope)` once the envelope holds something. `look` = the current item's group spot.
- `rightRule`: the line said after a right move (below). `missNote`: the concept note (rewritten notes in §4.5).

### 4.1 The staff-kit question: `approved`, `idea`, `locked-plan`
**Speaker: Maya Lewis, Youth librarian.** Line templates (all under 30 words):
- `approved`: "Claude drafted the {Paper Bridges} {supply list}. It's about to go in the staff kit, and Tuesday's librarians will change it to suit their group."
- `locked-plan`: "Claude sent the {Shadow Theater} plan as a {PDF / screenshot}. It's about to go in the staff kit, and Tuesday's librarians will change it to suit their group."
- `idea`: "{Jonah} from the youth team pinned {Rooftop astronomy} to the board. It's about to go in the staff kit so librarians can start preparing it."
- `idea`, rain plan: "The June 4 minutes mention a rain plan. It's about to go in the staff kit so librarians can start preparing it."
- Follow-up (Claude's new draft): "Claude sent a new version of the {program} plan back. It's about to go in the staff kit."

**Evidence.** Box label: "What Claude made". Headline: the title ("Paper Bridges · supply list", "Rooftop astronomy (R-31)", "Rain plan", "Shadow Theater plan"). Facts:
- "Made from" → "Signed minutes · June 4", "Planning whiteboard", or for the rain plan "Signed minutes · June 4 (pending)"
- "Its form" → "Editable doc", "PDF export", "Screenshot" or "Pinned card"

The rain plan is the subtle `idea`: it *is* in the minutes, but as pending, so the board hasn't approved it. Keep the evidence consistent: its body stays "Move Paper Bridges to the community room when it rains. Pending in the June 4 minutes."; its source changes from "Planning whiteboard" to "Signed minutes · June 4 (pending)" in `pieceFor("idea")`.

More details: the body; the Signed minutes paper; the Staff kit paper ("Librarians change the steps before every session, so they need something they can edit"); the Ideas whiteboard paper (for `idea`).

**Question:** "Is this ready for the staff kit?"

| Answer | Detail | Route | Place in the room | Words |
|---|---|---|---|---|
| Yes, into the staff kit | Librarians start preparing it. | `kit` | Staff kit box | 9 |
| Back to Claude first | For a copy staff can change. | `redo` | Back to Claude | 10 |
| Hold it with the ideas | Until the board approves it. | `ideas` | Ideas tray | 10 |

Right: `approved` → kit (9 words), `locked-plan` → redo (10), `idea` → ideas (10). Each is right once.

**Hints (the same for all three kinds):**
1. "Read “Made from” and “Its form”. Has the board approved this, and can a librarian change it?"
2. "Only what the signed minutes approve goes to staff, and staff need something they can edit."

**Rule after a right move:**
- `approved`: "Approved, and in a form staff can edit. On the exam: an editable doc (a Claude doc or a Word file) for people who revise the content."
- `idea`: "Ideas wait apart from decisions until there's a vote. On the exam: brainstorm and extract in separate prompts, and keep their outputs apart."
- `locked-plan`: "The right plan in a form its readers can't change. On the exam: match the output format to the person or system that uses it."

**Consequence texts to reword** (`consequence()`):
- `idea` + `redo` (was "Claude was asked to redraft an idea that only needed somewhere to wait."): "Claude turned {Rooftop astronomy} into a polished plan. It now looks ready for staff, and the board still hasn't voted on it." Minutes 3, not a stake.
- `locked-plan` + `kit`: "A {PDF} went in the staff kit. Librarians can't change it, so Maya retyped the steps by hand again."
- `approved` + `redo`: "Claude redrafted the {Paper Bridges} plan, which staff could already edit. The kit waited a round."
- `locked-plan` + `redo` (right): "Claude sent the {Shadow Theater} plan back as a doc staff can edit." (The follow-up piece then arrives, its form "Editable doc".)
- Replace "Artifact" with "doc" / "a doc staff can edit" in every reachable text. Keep the words "staff kit" everywhere: the answer uses them.

### 4.2 The catalog question: `json-ids`, `unvoted-ids`, `text-list`
**Speaker: Reese Park, Reference librarian** (use Reese for all three so the voice doesn't tell them apart). One line for all three: "Claude made Saturday's catalog list. The loader is about to publish every program on it." (15 words) The line states only the stake. The loader's shape lives in the briefing, the Catalog contract paper and hint 1, so `text-list` isn't guessable from the line.

Follow-up: "Claude sent the catalog list back. The loader is about to publish every program on it."

**Evidence.** Box label: "Saturday's catalog list". Headline: the body, as code (`["P-18","S-26"]`, `["S-26","P-18"]`, `["P-18","R-31"]`, `P-18, S-26`, "The approved programs are Paper Bridges (P-18) and Shadow Theater (S-26).", `• P-18 • S-26`). Facts:
- "Made from" → "Signed minutes · June 4" or "The planning chat"
- "The board approved" → "P-18 Paper Bridges · S-26 Shadow Theater"

Every `json-ids` list now holds exactly those two (§1 #4), so the fact row and the right answer agree.

More details: the Catalog contract paper ("The loader reads a JSON list of program IDs, like ["P-18","S-26"], and rejects any other shape. It publishes every ID in a valid list, so each must be in the signed minutes."); the Signed minutes; the Ideas whiteboard (when `unvoted-ids`).

**Question:** "Is this list ready for Saturday's catalog?"

| Answer | Detail | Route | Place | Words |
|---|---|---|---|---|
| Yes, load it | The loader publishes every program on it. | `catalog` | Catalog loader | 10 |
| No, back to Claude | For a list from the minutes, in JSON. | `redo` | Back to Claude | 12 |
| Hold it with the ideas | Until the board votes on what's on it. | `ideas` | Ideas tray | 13 |

Right: `json-ids` → load (10), `unvoted-ids` and `text-list` → redo (12). "Hold it with the ideas" is the tempting near miss for `unvoted-ids` (it does contain an idea). "Yes, load it" is the tempting near miss for `text-list` (the IDs are right).

**Hints:**
1. "Check each ID against “The board approved”, then the shape: the loader reads only a JSON list like ["P-18","S-26"]."
2. "The loader publishes whatever it's given. It needs the right shape and exactly the voted IDs; a list that loads isn't a list that was approved."

**Rule after a right move:**
- `json-ids`: "The loader's shape, and exactly the programs the minutes approve. On the exam: structured output (JSON) for software, checked against its source."
- `unvoted-ids`: "It would have loaded, with an unvoted program in it. On the exam: pull decisions from the record that holds them, in a prompt of their own."
- `text-list`: "Right IDs, wrong shape: the loader can't read text. On the exam: give software the exact format it parses, and check it before import."

**Consequence texts to reword:**
- Use "list" for "payload" and "array" everywhere in reachable texts (the answers say "list").
- `json-ids` right (`rightText`): "Green lamp. The loader published Paper Bridges and Shadow Theater, the two programs in the signed minutes."
- `unvoted-ids` + `ideas`: "The whole list waited with the ideas, so Saturday's catalog launched without Paper Bridges or Shadow Theater."
- `text-list` + `catalog`: "Red lamp. The loader rejected {plain text}: it reads only a JSON list of IDs. Saturday's catalog launched without the voted programs."
- `json-ids` + `ideas`: "The voted list waited with the ideas, and Saturday's catalog launched empty."
- `unvoted-ids` + `catalog`: keep ("Green lamp, wrong program: … That's last year again."), changing "valid array" to "valid list".

### 4.3 The reader question: `routine`, `written-notes`, `conflicts`
The question asks for judgment, not a lookup: **what kind of batch is this?** The box shows the batch itself; the trial lives on the reader boards in the room (§3). The learner reads a sample, decides whether it is like ticked boxes, written notes or records that disagree, then reads that line on the boards.

**Speaker: Reese Park.**
- `routine`: "Ana at the front desk brought in {20} {sign-up forms}. Claude is about to tag each one by age group and session." (21 words)
- `written-notes`: "Ana brought in {20} {volunteer availability forms}. Claude is about to tag each one by the sessions they can do." (19)
- `conflicts`: "{The June 4 draft minutes and the signed copy} disagree in ten places. Claude is about to work out which version holds." (21)

**Evidence.** Box label: "Today's batch". Headline: one sample from the batch, set as a form or a quote:
- `routine`: "Age 9–12 ☑ · Tuesday ☑ · Thursday ☐" (or the supply-request / reading-log equivalent)
- `written-notes`: "“Tuesdays are fine except the 22nd, and Thursdays only after swim.”" (or "“She can come once her brother's camp ends in July.”")
- `conflicts`: "Draft: Shadow Theater in Room B · Signed: Room C"

Facts:
- "In the batch" → "20 sign-up forms, boxes ticked" / "20 forms, answers in their own words" / "10 places two records disagree"
- "Needed" → "18 of 20" or "8 of 10" (scaled for batches of 40)

More details: a "What the readers are" paper: "Quick is a faster, lower-cost model tier (like Haiku). Deep is a more capable, slower tier (like Opus). The dial on Quick is its effort setting: the same model working more thoroughly, a little slower and dearer. In Claude, effort and thinking are separate settings." Plus a "Last month's trial" paper holding the same three lines as the boards. That paper is the accessible fallback (a screen reader can't read the canvas, and a small window may blur the boards); the boards stay the primary evidence, and the hint points at them.

**Question:** "Which reader should take this batch?"

| Answer | Detail | Route | Place | Words |
|---|---|---|---|---|
| Quick | The fast, low-cost model as it is. | `quick` | Quick machine | 8 |
| Quick, more effort | Same model, its effort dial turned up. | `effort` (new) | Effort dial on Quick | 10 |
| Deep | The more capable, slower model. | `deep` | Deep machine | 6 |

Right: `routine` → Quick, `written-notes` → Quick, more effort, `conflicts` → Deep. Each answer wins once.

**Batches (all low-stakes; nothing medical, allergy, consent or photo-permission is ever a reader batch):**
- `routineBatches`: `["sign-up forms", 20]`, `["craft-supply requests", 40]`, `["reading-log sheets", 20]`, `["room-booking requests", 20]`. Body "{n} {what} to tag by age group and session."
- `notesBatches` (new): `["volunteer availability forms", 20]`, `["sign-up forms with parents' notes", 20]`, `["reading-club requests in parents' words", 40]`. Their sample quotes are only about days and times.
- `conflictBatches`: unchanged.

**Hints:**
1. "Is this batch ticked boxes, answers in people's own words, or two records that disagree? Read that line on the reader boards."
2. "Use the cheapest reader that meets the bar. Turn up Quick's effort before switching to Deep, and switch only when the dial falls short."

**Rule after a right move:**
- `routine`: "Plain Quick met the bar. On the exam: a faster, lower-cost tier is right when it meets the measured bar; more effort only adds time and cost."
- `written-notes`: "The dial closed the gap without a bigger model. On the exam: raise effort on the same model before switching tier, when the trial shows it's enough."
- `conflicts`: "Only Deep met the bar; more effort didn't close Quick's gap. On the exam: switch to a more capable tier when effort alone falls short."

**Consequences (new or changed):**
- `routine` + `effort`: "Quick, more effort, tagged {18} of {20} in {18} s: the same score as plain Quick, slower and dearer." Minutes 1.
- `routine` + `deep`: keep ("…the same as Quick, in 24 s: twice as long, for no gain."), minutes 2.
- `written-notes` + `quick`: "Quick tagged {13} of {20}; the minimum is {18}. Forms like “Tuesdays except the 22nd” went to the wrong session, and Maya re-sorted them." Minutes 4.
- `written-notes` + `effort` (right): "With its dial up, Quick tagged {18} of {20} in {18} s. The minimum is {18}, at half Deep's cost."
- `written-notes` + `deep`: "Deep tagged {18} of {20} in {24} s: the same score Quick reached with its dial up, slower and at twice the cost." Minutes 2.
- `conflicts` + `effort`: "Quick, more effort, caught 6 of 10 disagreements in {batch}; the minimum is 8. Reese rechecked them by hand." Minutes 5.
- `written-notes` sent to a container: reuse the `routine` texts ("{name} landed in the staff kit untagged…").
- Any other kind to `effort`: "Quick read {name} like a batch of forms and tagged it. {lost}", minutes 3.

**Trial data:**
```ts
export const trial = {
  routine:   { per: 20, minimum: 18, quick: { right: 18, seconds: 12 }, effort: { right: 18, seconds: 18 }, deep: { right: 18, seconds: 24 } },
  notes:     { per: 20, minimum: 18, quick: { right: 13, seconds: 12 }, effort: { right: 18, seconds: 18 }, deep: { right: 18, seconds: 24 } },
  conflicts: { per: 10, minimum: 8,  quick: { right: 4 }, effort: { right: 6 }, deep: { right: 9 } },
} as const;
```
`routeCents.effort: 3`, `routeMinutes.effort: 1`. `routineRun(size, reader)` takes the trial row and `"quick" | "effort" | "deep"`. These numbers are invented, like the whole trial; they stay labelled "last month's trial" and never claim a real model's score.

### 4.4 The handoff question: `dated-note`, `chat-handoff` (whole chat, one-line recap)
**Speaker: Maya Lewis.** One line for all: "Next week's team works on their own accounts, so our chats and memory don't reach their new chat. This is about to go in their envelope." (27 words)

Follow-up: "Claude sent back the dates with their sources. They're about to go in next week's envelope."

**Evidence.** Box label: "For next week's chat". Headline: the body ("Confirmed: Paper Bridges (P-18) Tue June 15…", "June 4 dates, brainstorming on Rooftop astronomy…", "Two programs approved. Details in the old chat."). Facts:
- "What it is" → "Short note", "The whole chat, 140 messages" or "One line"
- "Parents will ask" → "Which events are confirmed, and on which days?"

More details: the Handoff note paper and the Signed minutes.

**Question:** "Is this what next week's chat should start from?"

| Answer | Detail | Route | Place | Words |
|---|---|---|---|---|
| Yes, into the envelope | Their new chat starts with exactly this. | `handoff` | Next-week envelope | 11 |
| No, back to Claude | For the confirmed dates, each with its source. | `redo` | Back to Claude (label `side: "down"`) | 12 |
| Share today's chat instead | So they can read everything we decided. | `share` (new) | Next week's screen | 11 |

Right: `dated-note` → envelope, `chat-handoff` → redo. "Share today's chat" is the real near miss: it feels like giving them everything, but a shared chat is a view-only snapshot they "can't reply, copy it into their own account, or continue" [S], so their new chat still starts empty, and the brainstorming comes along to be read.

**Hints:**
1. "Picture the parent's question. Does this answer it, and does it bring along anything nobody approved?"
2. "Their new chat, on their own accounts, can't see this one: it starts from what you put in the envelope. Give it the confirmed facts and where each comes from."

**Rule after a right move:**
- `dated-note`: "Confirmed dates with their sources are what their new chat needs. On the exam: carry verified facts into a fresh chat, or keep them in the team's Project knowledge."
- `chat-handoff`: "The whole chat carries old brainstorming; a one-liner drops the dates. On the exam: summarize the verified decisions and restart, leaving drafts and ideas behind."

**Consequences:**
- Existing texts are already in the answers' words. Change "Next week's chat got nothing" to "Next week's chat started with nothing".
- `dated-note` + `share`: "Next week's team got a view-only copy of today's chat. They can't continue it, so their new chat started with nothing, and the dates stayed here." Minutes 4.
- `chat-handoff` + `share`: "Next week's team got a view-only copy of today's chat. Their new chat started with nothing, and Jonah read the old brainstorming and told a parent Rooftop astronomy is on." Minutes 6, stake (the same harm as the whole chat in the envelope).
- `share` is offered only on the handoff question; any other kind sent there falls back to "{Name} went to the wrong place."

### 4.5 Rewritten concept notes (shown as "why" after a miss)
- `approved`: "Librarians change the steps before every session, so an approved plan goes to them as an editable doc: a Claude doc, or a Word file." examTerm "Editable output for people who revise it".
- `idea`: keep; the rain-plan variant adds "Pending in the minutes isn't approved."
- `json-ids`: "The loader reads a JSON list of program IDs and publishes every one. Right shape, and exactly the programs the minutes approve: load it."
- `locked-plan` (new): "The plan is right, but librarians can't change a PDF or a screenshot. Ask Claude again for a doc staff can edit." examTerm "Match the output format to its reader", objective 2.6.
- `text-list` (new): "The IDs are right, but the loader reads only a JSON list like ["P-18","S-26"]. Ask Claude for exactly that shape." examTerm "Exact structured format for software", objective 2.6.
- `routine`: "On ticked-box forms all three readers scored 18 of 20, the minimum. Plain Quick was fastest and cheapest. When the faster tier meets the bar, use it."
- `written-notes` (new): "On forms in people's own words Quick tagged 13 of 20; the minimum is 18. With its effort turned up it tagged 18, faster and cheaper than Deep. Try more effort on the same model before switching." examTerm "Raise effort before switching to a larger tier", objective 3.2.
- `conflicts`: "On records that disagree Quick caught 4 of 10, and 6 with more effort; Deep caught 9; the minimum is 8. When effort doesn't close the gap, use the more capable tier."
- `dated-note`: "Next week's team works on their own accounts, so their new chat can't see this one. Confirmed dates, each with its record, let them answer a parent."
- `chat-handoff`: examTerm → "Summarize the verified decisions and restart". Add to the note: "Sharing the chat gives them a copy to read, not a chat to continue."

### 4.6 Day plan changes
- `Concept`: replace `wrong-format` with `locked-plan`, `text-list`; add `written-notes`. 11 kinds.
- `Route`: add `effort`, `share`.
- `unlockOrder`: `[["approved","idea","json-ids","unvoted-ids"], ["routine","written-notes","conflicts"], ["dated-note","chat-handoff","locked-plan","text-list"]]`. Day 1 brings both day-1 questions with their contrasts; day 2 brings all three readers together, so every answer is right once on the day the reader question first appears; day 3 brings the handoff pair and the two wrong-shape kinds (whose questions the learner already knows). Keep `size` (5, then 6).
- `copy.unlock`: `routine`: "New today: batches for the readers. Some are ticked boxes, some are in people's own words, and some are records that disagree." `dated-note`: "New today: notes for next week's team, and drafts in a shape their reader can't use."
- `pieceFor("json-ids")`: `[[...approvedIds], [...approvedIds].reverse()][pick % 2]`.
- `pieceFor("locked-plan")`: the PDF and Screenshot variants (meant kit). `pieceFor("text-list")`: Plain text, Sentence, Bulleted list (meant catalog). `correctRoute` → `redo` for both. `replacedRoute` → `kit` / `catalog`. The locked-plan's `next` piece has format "Editable doc".
- `pieceFor("written-notes")`: from `notesBatches`; `correctRoute` → `effort`; `replacedRoute` → `deep` (last summer put forms through the bigger model).
- `normal()` (11 pieces): approved0, idea0, json-ids0, unvoted-ids0, routine0, written-notes0, conflicts0, dated-note0, chat-handoff0, text-list0, locked-plan1.
- `big()` (still 30): change `["wrong-format",0]` → `["text-list",0]`, `["wrong-format",1]` → `["locked-plan",0]`, `["wrong-format",2]` → `["text-list",1]`, `["routine",2]` → `["written-notes",0]`, `["routine",4]` → `["written-notes",1]`.

---

## 5. Stage 2 design (`TalkPlan`, one setting per page)

The nine-line, seven-chip packing list becomes **four pages, one per question**. Each page is a `custom` setting built from `Fields` and one `Choices` row per kind. Each row offers only that question's three answers. Every kind still maps to one route, so `byRules` and `rules.kinds` are unchanged in shape (now 11 kinds).

| Page (`id`) | Name (plain words · real term) | `room` | `line` (Reese, why it matters) | `question` | Rows (kind: row label) | Options per row |
|---|---|---|---|---|---|---|
| `staff` | What goes to staff · *output for people who revise it* | the staff kit box | "On launch day Claude packs on its own. Whatever lands in this box, librarians run sessions from." | "Where does each of these go?" | `approved`: "An approved plan, as an editable doc" · `idea`: "An idea, or a plan the minutes list as pending" · `locked-plan`: "An approved plan as a PDF or a screenshot" | Into the staff kit (`kit`) · Back to Claude for a copy staff can change (`redo`) · Hold it with the ideas (`ideas`) |
| `catalog` | What the catalog loads · *structured output for software (JSON)* | the catalog loader | "The loader publishes every ID it's handed. Nobody checks it on Saturday." | "What should happen to each kind of list?" | `json-ids`: "A JSON list of exactly the approved IDs, e.g. ["P-18","S-26"]" · `unvoted-ids`: "A JSON list Claude built from the planning chat" · `text-list`: "The right IDs as text, e.g. P-18, S-26" | Load it (`catalog`) · Back to Claude: from the minutes, in JSON (`redo`) · Hold it with the ideas (`ideas`) |
| `readers` | Which reader takes a batch · *model tier and effort* | the three readers and the dial | "Every reader costs time and money. Last month's trial is on the boards." | "Which reader takes each kind of batch?" | `routine`: "Forms with boxes ticked: needed 18 of 20" · `written-notes`: "Forms in people's own words: needed 18 of 20" · `conflicts`: "Records that disagree: needed 8 of 10" | Quick (`quick`) · Quick, more effort (`effort`) · Deep (`deep`) |
| `handoff` | What next week's chat starts from · *context for a fresh chat* | the envelope and next week's screen | "Next week's team can't see today's chats. The envelope is all their new chat gets." | "What goes in their envelope?" | `dated-note`: "Confirmed dates, each with its source" · `chat-handoff`: "The whole chat, or a one-line recap" | Into the envelope (`handoff`) · Back to Claude for the dates and sources (`redo`) · Share today's chat instead (`share`) |

- **Starting draft:** last summer's way (`replacedRules`), prefilled **without any label**: approved, idea, locked-plan → kit; json-ids, unvoted-ids, text-list → catalog; routine, written-notes → Deep; conflicts → Quick; dated-note, chat-handoff → envelope. Nothing in the rows says which value is last summer's (a " · last summer" tag would turn most rows into a two-way guess). The learner runs the day, sees which rows the run blames, and changes them: the diagnose-and-change story. Page `line`s and the briefing say "This is the list we used last summer."
- **Examples for kinds not met:** `PlanSetting.sample` = the page's group example built from `rules.kinds[...].sample` through the same `box()` as stage 1, when none of the page's kinds has been met (`!shifts.concepts[kind]`). Rows also carry their inline `e.g.`, so a single unmet row on a met page still has its example.
- **Hints (one per page, pointing back):**
  - `staff`: "Think back to Rooftop astronomy and the PDF: what did each need before it could reach staff?"
  - `catalog`: "Remember the list from the planning chat: the loader would have accepted it."
  - `readers`: "Read the boards again: for each kind of batch, which is the cheapest reader that meets the bar?"
  - `handoff`: "Picture the parent's question, and what a read-only copy of today's chat would let their new chat say."
- **`onView`**: sets `KitScene.look` to the page's spot, so the room turns to the box, the loader, the readers or the envelope.
- **Blame:** `groupIssues(steps, ["staff","catalog","readers","handoff"], step => ({ setting: pageOfKind[kind], because: `Your list sends “${rowLabel}” ${optionLabel(lower-case)}.` }))`. Example: "Which reader takes a batch · Your list sends “Forms in people's own words” to Deep." The learner fixes the setting at fault, named in their own row words.
- **Run copy.**
  - `words`: run "Run a normal prep day", rerun "Run the day again", next "Go to the summer reading launch", skip "Show the whole day", today "Last summer's way", room "On the table", change "Change the packing list".
  - `say` while running: "Claude is packing on your list. Watch the loader's lamp and the readers."
  - On a miss: "A normal prep day: {right} of {total} went where their reader could use them. Each list line that sent one wrong is below."
  - When clean: "Every piece reached someone who could use it. Saturday is thirty pieces, and nobody's at the table."
- **Board that must stay a board:** none. The four pages replace the packing-list form entirely.

---

## 6. Stage 3 design (`TalkDay`)

**Baseline, measured with the current pack** (before the split, the json-ids fix and the new routes): the sound list 30 of 30 right, 30 of 36 staff minutes, $1.39 of $1.60, 0 unvoted out. Last summer's way: 11 of 30 right, 112 minutes, $1.26, 7 unvoted out, R-31 loaded, 3 lists rejected, the parent told "Rooftop astronomy is on this summer's calendar."

**Expected after the changes** (by hand from the route costs; **re-measure** with `scripts/check-kit-table.cjs` once built). The two `routine` → `written-notes` swaps in `big()` move the sound list from Quick (2¢) to effort (3¢) and add 1 minute each: about $1.41 and 32 minutes. Last summer's way already sent those batches to Deep, so it stays about $1.26. The budget (88%) and checking time (89%) are then a near tie for the sound list, so a "which limit comes closest" guess has no clear answer. **Change the guess.**

- **Before (Maya):** "Summer reading launches Saturday. Thirty pieces cross the table and Claude packs them on your list. Then a parent asks next week's chat what's confirmed." (26 words) The plan list shows the four pages with one value each, e.g. "What the catalog loads: load exact approved JSON lists; redo the rest".
- **Guess:** `words.guess` "Before the launch runs: which way will spend less of the $1.60 budget?". Desk-local guesses (TalkDay takes any `{id, label, detail}` list):
  - "Your packing list": "Quick where it's enough, Deep for disagreements"
  - "Last summer's way": "Deep on every form, nothing sent back to Claude"

  Expected answer: last summer's way spends less (about $1.26 against $1.41), and lets 7 unvoted programs out. That is the surprise with a lesson: the cheap run isn't the one that held; the sound list pays for its trips back to Claude. **Check after building:** if the measured gap is under 10 cents, fall back to "Both runs stay inside the budget; only one keeps unvoted programs out" as a statement, and use the old limit guess with the result line "Both close to the limit".
  `guessNote`: "A guess, not a score. Picking one starts the launch." Result text when right: "Last summer's way spent less, and let {7} unvoted programs out. Yours paid for the trips back to Claude." When wrong: the same sentence, starting "Last summer's way spent less:".
- **Run line:** `running` "Claude is packing on its own. Watch the loader's lamp and the readers." `latest`: "{customer}: {consequence text}". skip "Skip to Saturday". The run lines come from `dayLines(steps, limits, "checking time", "unvoted out")`.
- **Headline against the old system** (`done.headline`, a ReactNode, so no kit change):
  - Line 1, when `old.stake > 0 && result.stake === 0`: "Last summer's way published Rooftop astronomy and let {7} unvoted programs out. Your list let none out."
  - Line 2: "A parent asked next week's chat which events are confirmed. Yours: “Paper Bridges on Tuesdays and Shadow Theater on Thursdays…” Last summer's: “Rooftop astronomy is on this summer's calendar.”"
  - Otherwise: "Your packing list held the summer reading launch."
- **`done.old`:** "Last summer's way on the same pile: {19} pieces went the wrong way, the loader rejected {3} lists, and {112} minutes of fixing." (Re-measure the numbers.)
- **Ending (Maya, `pack.day.held`):** "The kit's ready, the catalog loaded only what the board voted, and next week's chat can answer parents. Claude keeps this packing list." `missed`: "We didn't make it. Each piece below names the line of the packing list that sent it the wrong way."
- **Room at the end:** focus moves to the next-week desk; the visitors appear; the chat lamp turns green (yours) or red (if not held).
- **Goals:** fix the first goal's label (§1 #11): "Every piece reached someone who can use it".

---

## 7. Exam bridge

### Audit of `proofQuestions` (`activity-kit.ts:389-510`, 10 items, `proofPerDay` unset = 2)

| Measure | Pack | Dec-7 CCAO-F samples | Target (`exam-realism.md`) |
|---|---|---|---|
| Stem words, median | **52** (38 to 62) | 63 | 60 to 85 |
| Option words, mean | **14.3** (q-json 1 to 4; q-both 8 to 11) | 22.9 | 18 to 25, even within an item |
| Correct strictly longest | 2 of 10 (q-unvoted, q-conflicts); tied or longest 5 of 10 | 33% | never systematic |
| Answer key | a 2, b 3, c 2, d 3 | n/a | balanced |

### The new pool (14 items, every concept has at least one)
`proofFor` (`lib/shifts/engine.ts:166-175`) ranks by missed concept, so each kind needs its own item or a learner who misses it gets no targeted question.

| Item | Concept | Objective → Dec | Plan |
|---|---|---|---|
| q-ideas | `idea` | 1.4 → 1.2 | Keep. Make option c a real near miss: "Brainstorm in the Project chat with the rules PDF attached, asking Claude to flag which ideas break a rule" (one chat, mixed purposes). |
| q-unvoted | `unvoted-ids` | 1.4 → 1.2 | Pad a, c and d to about 20 words; trim b so it isn't longest. |
| q-sequence (new) | `unvoted-ids` | 1.4 → 1.2 | Sequencing item, below. |
| q-formats | `approved` | 2.6 → 2.4 | Keep. Raise c and d to about 21 words. |
| q-locked (new) | `locked-plan` | 2.6 → 2.4 | Below. |
| q-shape | `text-list` (was `wrong-format`) | 2.6 → 2.4 | Add evidence: "last month's import rejected 3 of 4 drafts with 'expected array'" and a tried fix ("asked Claude to be more careful with formatting"), about 65 words. |
| q-json (rewritten) | `json-ids` | 2.6 → 2.4 | Scenario item, below. |
| q-routine | `routine` | 3.2 → 3.2 | Even out options to 18 to 20 words. Make d an effort distractor: "The smaller model at its highest effort setting, so that it reads every intake form more carefully before tagging it." |
| q-effort (replaces q-both) | `written-notes` | 3.2 → 3.2 | Effort is the right answer, below. |
| q-conflicts | `conflicts` | 3.2 → 3.2 | Rewrite as Exemplar A (effort tried and short). |
| q-handoff | `dated-note` | 3.4 → 3.3 | Keep. |
| q-project (new) | `dated-note` | 3.4 → 3.3 | Exemplar B (Project knowledge, a new scenario). |
| q-whole-chat | `chat-handoff` | 3.4 → 3.3 | Rewritten below. |

`q-both` is dropped: its scenario was this mission's own library (recall, not transfer), and its "choose per workload" point is now carried by q-routine, q-effort and Exemplar A together.

**`proofPerDay`: 3.** Fourteen items over three counted days; the engine puts missed concepts first.

### Exemplar A (replaces q-conflicts; effort tried and short; stem 77 words, options 20 to 22)
> **Prompt:** A legal aid clinic uses Claude to reconcile pairs of intake notes that contradict each other on dates and names. On a 12-pair trial, the faster model at its default effort resolved 5 correctly, the same model at high effort resolved 7, and the more capable model at default effort resolved 11. The clinic needs at least 10 of 12, and the faster model already handles its routine intake tagging well. What should reconcile the contradictory notes?
> - a. The faster model at high effort, because raising effort within one model is usually a better lever than switching to another model. *(Often true, but here it was measured: 7 of 12 is still below the bar of 10.)*
> - b. The more capable model at default effort, since it is the only setting in the trial that clears the bar of 10. ✔ *(Chosen from measured results on this slice; the faster model keeps the routine work.)*
> - c. The faster model at default effort, with a longer prompt telling it to check every date and every name with extra care. *(Nothing in the trial shows an instruction closing a gap from 5 to 10.)*
> - d. The more capable model at its maximum effort setting, since the hardest slice deserves the most reasoning the clinic can buy. *(Default effort already clears the bar; maximum effort often adds time and cost for little gain [EF].)*
>
> **Explanation:** Choose tier and effort per workload from measured results. Effort is a real lever within a model, but when the measured gap remains, the harder slice needs the more capable tier, and only as much effort as clears the bar. (Sources: [C], [EF].)

Option d replaces the earlier "both models, disagreements to staff", which is a legitimate ensemble-plus-review pattern for low-volume work ([C] "Combine models") and could fail review.

### q-effort (replaces q-both; effort is right; stem 84 words, options 20 to 21)
> **Prompt:** A high school front office uses Claude to sort about 300 parent absence notes a week into excused, unexcused and follow-up; staff read every follow-up note themselves. Many notes are free text, such as "Back Thursday after the orthodontist, if the swelling's down." On a 50-note trial, the faster model at its default effort sorted 41 correctly, the same model at a higher effort sorted 47, and the more capable model sorted 48 at twice the cost. The office needs 46 of 50. Which setup should sort the weekly notes?
> - a. The faster model at a higher effort setting, since it clears the bar of 46 without paying for a larger model. ✔ *(The cheapest setting the trial shows meeting the bar; effort is the lever that closed the gap.)*
> - b. The more capable model at its default effort, since it scored highest and attendance records are worth the extra cost. *(It meets the bar too, but one more right note doesn't justify twice the cost when 47 already clears it.)*
> - c. The faster model at its default effort, with a prompt asking it to read each free-text note slowly and carefully. *(The trial measured a setting that clears the bar; this one is untested and starts five notes short.)*
> - d. The faster model at its default effort, since 41 of 50 is close enough and staff can fix the rest by hand. *(Below the office's own bar; about 54 wrong notes a week land on staff.)*
>
> **Explanation:** Tuning effort is often a better lever than switching models. When a higher effort setting on the faster tier meets the measured bar, use it before paying for a larger tier. (Source: [C], [EF].)

### Exemplar B: q-project (new; concept `dated-note`; stem 80 words, options 20 to 22)
A new scenario, so it doesn't repeat q-whole-chat: this one asks **where** verified facts should live so a successor's many chats can use them; q-whole-chat asks **what** one new chat should start with.
> **Prompt:** A youth soccer league's registrar planned the season's game days in her own chats over several weeks, outside the league's shared Project, and those chats mix the confirmed schedule with venues the board rejected. The league is on a Team plan, she can edit the Project, and the registrar taking over next week has been invited to it. Parents will ask the new registrar about game days all season, in many separate chats. What should the outgoing registrar do?
> - a. Paste the confirmed schedule into the first message of every new chat the new registrar opens, so each one starts from it. *(Works only in chats someone remembers to seed; Project knowledge is used in every chat in the Project.)*
> - b. Add a short file to the Project's knowledge listing each confirmed game day beside the signed schedule entry it comes from. ✔ *(Claude uses Project knowledge in each chat within the Project [P], and every date is traceable.)*
> - c. Ask Claude for a recap of all the season's planning and add that recap to the Project, so nothing that was discussed is lost. *(A recap of the planning carries the rejected venues into every chat in the Project.)*
> - d. Leave the Project as it is, and tell the new registrar to message her whenever a parent asks about a game day. *(Puts a person in every answer and leaves the new registrar's chats nothing to answer from.)*
>
> **Explanation:** Carry only verified facts, with their sources, to where the next person's chats will use them. For reference material a team shares all season, that is the shared Project's knowledge, not a pasted transcript or a person on call. (Sources: [P], [V], lesson 3.3.)

Conditions in the stem, each needed for b to be right: Team plan (project sharing exists only on Team and Enterprise [P]); she can edit (changing knowledge needs "Can edit" [V]); the successor is invited; the old chats sat outside the Project (so the projects beta's shared memory [P] can't be the answer). No memory-based distractor: whether project memory is shared between members is not stated [M].

### q-whole-chat (rewritten; concept `chat-handoff`; stem 67 words, options 19 to 22)
> **Prompt:** A volunteer coordinator's 200-message chat holds next month's confirmed shift dates alongside brainstorming about events the committee later turned down. Next week a new coordinator takes over on her own account, in a new chat that cannot see this one. Volunteers will ask her which shifts are confirmed, and the committee wants each answer traceable to the signed schedule. What should her new chat start with?
> - a. The whole 200-message chat pasted into her first message, so that no detail of the month's planning is lost along the way. *(The rejected events come along, and the new chat may present them as plans.)*
> - b. A one-line note saying the shifts are confirmed, with a reminder that the full details can be found in the old chat. *(Her chat can't see the old one, so it can't say which dates.)*
> - c. Nothing pasted in; instead the outgoing coordinator shares the old chat with her, so she can read every decision and its reasoning. *(A shared chat is a view-only snapshot she can't continue or copy into her account [S]; her new chat still has no dates.)*
> - d. The confirmed shift dates, each listed beside the signed schedule entry that confirms it, and nothing from the brainstorming. ✔ *(Exactly the verified facts volunteers will ask about, each traceable, with no stale ideas.)*
>
> **Explanation:** Her new chat, on her own account, can't see the old one, so it knows only what she gives it. Carry forward the verified facts the next task needs, with their sources, and leave exploratory material behind. (Sources: [S], [M], lesson 3.3.)

### q-json (rewritten; concept `json-ids`; stem 74 words, options 19 to 22)
> **Prompt:** A community theater's season loader reads a JSON array of show ID strings and publishes every ID it receives. The board's signed minutes approve T-3 and T-8; T-5 was discussed but not voted. In a new chat given only the minutes, Claude returned `["T-8","T-3"]`. One volunteer wants it reordered to match the minutes, and another wants T-5 added so the page is ready if it passes. What should happen before Saturday's load?
> - a. Load it as Claude returned it: it parses as an array of strings and holds exactly the two shows the minutes approve. ✔ *(Shape and content both match the contract; the contract says nothing about order.)*
> - b. Ask Claude to reorder the array to match the minutes first, since a loader could treat the order as each show's priority. *(Nothing in the contract makes order meaningful; the list is already right.)*
> - c. Add T-5 now, so that the season page is ready the moment the board approves it at next month's meeting. *(The loader publishes every ID, so T-5 goes live without a vote.)*
> - d. Wrap the array in an object labelled "shows", so that staff reading the import log can see what the list holds. *(The loader reads an array; an object fails its contract.)*
>
> **Explanation:** Shape and content are separate checks: the output must be the structure the consumer parses and hold exactly the values the source of truth supports. (Source: [H], lesson 2.4.)

### q-locked (new; concept `locked-plan`; stem 66 words, options 20 to 22)
> **Prompt:** A middle school's science department asked Claude for next term's lab activity plans. Claude produced a polished PDF, and the department head also saved a screenshot of each page to the shared drive. Six teachers will adjust timings, materials and group sizes for their own classes before every lab, and they want to keep making changes all term without waiting on anyone. What should the department head do?
> - a. Ask Claude for the plans as an editable doc the teachers can change directly, such as a Claude doc or a Word file. ✔ *(People who revise content need a format they can edit; Docs export to Word, PDF, Markdown and Google Docs [A].)*
> - b. Keep the PDF as the master copy, and ask teachers to write their changes in the margins of their own printouts. *(The changes end up scattered on paper, and the shared plan never changes.)*
> - c. Share the screenshots in the department's group chat, because images open on every phone without any extra software. *(They open anywhere, but nobody can edit an image.)*
> - d. Ask Claude to regenerate the PDF whenever a teacher sends a change, so the master copy always stays locked and consistent. *(Every edit then waits on one person and a new PDF; teachers can't change it themselves.)*
>
> **Explanation:** Match the output format to the person who uses it: people who revise content need an editable format. (Sources: [A], [F].)

### q-sequence (new; concept `unvoted-ids`; ordering item, the CCAO-F sequencing shape per `exam-realism.md`)
> **Prompt:** A library is loading this month's approved program IDs into its catalog, which reads a JSON array and publishes every ID it receives. The planning chat also holds brainstormed programs nobody voted on. The steps are: (A) ask Claude for the IDs as a JSON array; (B) load the array into the catalog; (C) check that it parses and that each ID appears in the signed minutes; (D) in a new prompt, give Claude only the signed minutes; (E) check the published catalog page. Which order keeps unvoted programs out?
> - a. D, A, C, B, E ✔ *(Grounded in the minutes, checked before it goes live.)*
> - b. A, B, C, D, E *(Loads a list drawn from the planning chat before anything is checked.)*
> - c. D, A, B, C, E *(Grounded, but loaded before it's checked, so a bad ID is live for a while.)*
> - d. A, D, C, B, E *(The array was written before Claude had only the minutes, so it came from the planning chat.)*
>
> **Explanation:** Separate extraction from brainstorming, ground it in the record, and check shape and content before anything goes live.

---

## 8. Implementation notes

### Files to touch
- **`lib/missions/packs/activity-kit.ts`**
  - Concepts: split `wrong-format` into `locked-plan` and `text-list`; add `written-notes` (types, `conceptNotes`, `pieceFor`, `correctRoute`, `replacedRoute`, `nameOf`, `lost`, `rightText`, consequence branches, `rules.kinds`, `normal`, `big`, `content.concepts`, `unlockOrder`, `copy.unlock`).
  - `pieceFor("json-ids")`: full approved set only, either order (§1 #4). `rightText` per §4.2.
  - `routineBatches` without allergy or photo-permission (§4.3); new `notesBatches`.
  - `pieceFor("idea")`: the rain plan's `source` = "Signed minutes · June 4 (pending)".
  - Routes: add `effort` (label "Quick, more effort", hint "The same model with its effort setting turned up") and `share` (label "Share today's chat", hint "A view-only copy of this chat for next week's team"). `trial` per §4.3; `day.routeCents.effort = 3`, `routeMinutes.effort = 1`; `share` costs nothing.
  - Replace "Artifact" with "editable doc" in route hints, notes and texts; `plan()` format "Editable doc".
  - Reword consequences, concept notes and hints (§2, §4).
  - Rewrite `guide.hand.talk` (briefing below).
  - Proof pool per §7 (14 items); `proofPerDay: 3`.
- **`lib/missions/kit-table.ts`**
  - `places`: add `{ route: "effort", label: "Quick, more effort", spot: "dial", reader: "the faster model at a higher effort setting", group: "reader" }` and `{ route: "share", label: "Share today's chat", spot: "screen", reader: "next week's team, read-only", group: "container" }`.
  - `Spot` adds `dial`, `screen`. `Reader` becomes `"quick" | "effort" | "deep"`; `readerRun` reads the trial row for the batch kind; its `tone` is "slow" when it meets the bar slower than the cheapest reader that does.
  - `KitScene.look?: Spot`; `KitScene.shared?: boolean` (the next-week screen shows the view-only copy).
  - `tableOf`: `case "effort"` writes the Quick readout with `effort: true`; `case "share"` sets `shared`.
- **`lib/scene/kit-room.ts`**
  - `export const kitPoint`; add `spotAt.dial` and `spotAt.screen`.
  - Build the effort dial on the Quick machine (a disc, a needle that rotates from about −60° to +60° over 0.6 s when an effort readout arrives, back after the result) and its trial plate.
  - Boards print the three trial lines and highlight the current batch's line (§3).
  - Next week's screen draws the grey view-only copy when `shared`.
  - Accept `residents` and drive them (§3). Return `focus` and `zoom`.
  - Reframe for the bottom box; update the header comment.
- **`lib/scene/mission-rooms.ts`**: no change if `buildKitRoom` keeps the `MissionRoomBuilder` signature (it receives `residents` as the fourth argument already).
- **`components/kit-table-desk.tsx`**
  - Add the layout A branch under `talkLayout()` with `data-dock="talk"`, keeping the old panel under `?work=panel`.
  - `tableStory: HandStory<Piece>` with `sayOf`, `evidenceOf`, `questionOf`, `answersOf` (the `RoomChoices` places from `kitPoint`), `hints`, `rules`, `skillCopy` (with the December crosswalk), and `TalkPacking` (TalkPlan, §5) and `TalkLaunch` (TalkDay with the desk-local spend guess, §6), built the way `night-watch-desk.tsx:42-353` is.
  - The old `Places` / `PackingList` must handle the new kinds and routes, since `places` drives them.
- **`scripts/check-kit-table.cjs`**: the reader loop becomes `["quick","effort","deep"]`. Assert: `effort` is right only for `written-notes`; `readerRun(conflicts, "effort").met === false`; `readerRun(notes, "quick").met === false`; every `json-ids` piece's IDs equal the approved set; no routine or notes batch name matches `/allerg|medic|permission|consent|photo/i`; `share` is never right. The `wrong-format` mentions follow the split. Re-measure §6 and print both spends.
- **`lib/claude/orientations/batch-c.ts:22-28`**: remove the off-mission terms and add "effort", "model tier", "Project knowledge" (glossary entries near `lib/glossary/work/batch-c.ts:84` if missing).
- **Flag only:** `lib/claude/curriculum/city-guide.ts:15` placement (§1 #10).

### Shared kit
- **Nothing new is required** for stages 1 to 3. `RoomChoices`, `TalkPlan` with `custom` + `Fields`/`Choices` + `sample` + `onView`, and `TalkDay` with a ReactNode headline and any guess list cover it.
- **One small optional kit change:** `pack.day.allGoal?: string` read by `goalLabels` (`lib/missions/kit.ts:198-200`). It is a one-line default-preserving change. The desk-local alternative (relabel `result.goals[0].label` before passing to `TalkDay`) leaves the stage 2 and old-panel goal lists wrong.

### Briefing copy (`guide.hand`)
- **goal:** "Pack today's pile: each piece goes where its reader can use it, and nothing the board hasn't approved gets out."
- **talk:**
  1. "Last summer an idea nobody voted on ended up in the catalog, and I retyped every activity by hand. Now everything Claude makes for the summer lands on this table first." → reply "Who uses what lands here?"
  2. "Librarians, who change plans before each session. The catalog loader, a program that reads only a JSON list of IDs. Readers for big batches. And next week's team, starting a new chat." → reply "How do I decide?"
  3. "Ask who reads it and what they can use. The signed minutes say what the board approved. Nothing unapproved gets out." → reply "Lay out today's pile"
- **steps:**
  1. "Read what Maya or Reese says is about to happen."
  2. "Check the piece: where it was made, its form, and what's in it."
  3. "Answer the question; the room shows where the piece went."
  4. "Read the result, then Continue."
- **setup goal:** "Fix last summer's packing list, one page at a time, then run a normal prep day until every piece reaches someone who can use it."
- **setup talk** line 2: "This is the list we used last summer. Run a normal day on it, see which lines send pieces the wrong way, and change those."
- **bigDay goal:** "Run the summer reading launch on your packing list and see what next week's chat tells a parent."

### Risks
- **Saved progress.** Records and rules keyed `wrong-format` become orphaned, and `written-notes` has no rule. `rulesComplete` then fails for existing players, so stage 3 locks until they open the packing list again. Map an old `wrong-format` rule onto both new kinds when reading `state.rules`, and copy a `shifts.concepts["wrong-format"]` record to both; `written-notes` needs one visit to the readers page (say so in the returning line).
- **Board legibility.** The trial now lives on the boards. At 1440×900 with the reader focus and zoom about 2.0, check that a 13-point equivalent is readable on all three boards and the dial plate. If not, enlarge the boards (the readers sit at the back wall, so there's room) before falling back to the "Last month's trial" paper.
- **Marker crowding.** The envelope (x 0.75) and the laptop (x 1.48) are about 0.7 m apart: put the laptop label `side: "down"`. On the readers, the dial label and the Quick label are about 0.45 m apart: put the dial label `side: "down"`, lift about 52. The share label sits on next week's screen; check it isn't under the bottom-left box (§3).
- **Invented numbers.** The trial (including the new rows) is fiction; keep it labelled "last month's trial" and never claim a real model's score.
- **Headline length.** If the 1440×900 end screen scrolls, move the parent's two answers to the room's chat screen and keep only "Yours named both programs and their days; last summer's named Rooftop astronomy."
- **Don't let the lamp turn red for `unvoted-ids`.** `check-kit-table.cjs` already asserts it stays green.

### Word-count targets (count everything visible, top row included)
| Screen | Target |
|---|---|
| Briefing, each page | ≤ 60 words |
| Stage 1 work screen | ≤ 110 (estimates: staff-kit 100, catalog 92, readers 92, handoff 104) |
| Stage 1 result | ≤ 70 (consequence ≤ 30 plus rule ≤ 28 plus Continue) |
| Stage 1 end of day | ≤ 130 before the exam questions |
| Stage 2 page | ≤ 120 (line ≤ 20, question ≤ 8, 2 to 3 rows × 3 options ≤ 9 words each) |
| Stage 2 run result | ≤ 110 |
| Stage 3 before | ≤ 110 (Maya 26, four plan lines, guess) |
| Stage 3 end | ≤ 130 (headline ≤ 55, old line ≤ 25, goals, Maya ≤ 25) |
| No screen scrolls at 1440×900 | play all three stages to check |

---

## 9. Revision log (critic pass, 2026-11-29)

**Blocking, all accepted and fixed:**
1. Partial catalog lists scored right → `json-ids` is only the full approved set (§1 #4, §4.2, §8). Speaker line no longer carries an example at all.
2. Allergy notes as fast-tier work → removed with photo-permission forms; only low-stakes paperwork becomes a batch, enforced by a check (§1 #5, §4.3, §8).
3. Effort never wins → new `written-notes` kind where "Quick, more effort" is right; each reader answer wins once; q-effort keys effort as correct while Exemplar A keys it as tried and short (§1 #6, §4.3, §7).
4. Exemplar B duplicated q-whole-chat → new soccer-league scenario about *where* facts live; q-json rewritten as a scenario item kept on `json-ids`; new q-locked for `locked-plan`; every concept has an item (§7).

**Improvements adopted:** "more effort" instead of "thinking harder"; an effort dial in the room as its own place; trial moved to the reader boards so the question needs a judgment about the batch; "Share today's chat" as the handoff near miss (and in q-whole-chat); Exemplar A option d replaced with a max-effort over-provisioning distractor; every "new chat knows only…" line scoped to their own accounts; stage 2 prefilled without "last summer" labels; rain plan shown as "Signed minutes · June 4 (pending)"; "(locked)" dropped from the PDF fact; the right staff-kit form named as "an editable doc (a Claude doc, or a Word file)"; Exemplar B states Team plan, edit rights, the invite and that the old chats sat outside the Project; one memory line in the handoff speaker line, with no claim about shared project memory; the catalog line keeps only the stake; the stage 3 guess changed after re-estimating the near tie.

**Fact disputes:** all accepted. Haiku 5.5 effort in claude.ai is now verified ([E], [EF]); "thinking" vs "effort" corrected ([E], [EF]); Exemplar B's conditions stated ([V]); the artifact editing claim narrowed ([A]); the `json-ids` `rightText` gap fixed.

**Rejected critique (partial):**
- "Keep the trial numbers *only* on the room's reader boards." Adopted as the primary evidence, but a "Last month's trial" paper stays behind "More details". A screen reader can't read the 3D boards, and a small window may blur them; the paper is one click away and isn't on the work screen, so nothing is shown twice there.
- The memory line ("our chats and memory don't reach them") is kept although [M] doesn't say in so many words that one person's memory never reaches another's account; the page describes memory as drawn from *your* chats, and the line makes no claim about shared project memory.

## 10. As built (conversion, 2026-12-06)

What differs from §3 to §6, and why:
- **No envelope, no "Share today's chat".** The pack had already moved next week's handoff into the team's **summer kit Project** (`handoff` route, "Summer kit Project"), with Team-plan, own-accounts framing, before this conversion. A Project reaches every chat the team opens in it, so the "share" near miss stops being the interesting wrong answer. The handoff question's answers are now "Into the summer kit Project" / "Back to Claude" / "In the staff kit". There is no `share` route. Wrong-but-tempting answers: a recap or a whole chat sent into the Project (`chat-handoff`), and the weekly prompt kept as a page in the staff kit (last summer's way).
- **A twelfth kind, `weekly-prompt`, homed at Dec 4.3** (recurring work in Project instructions, the same for whoever takes it over). It sits on the handoff question (right: the Project). `skillCopy` maps 7.3 → 4.3 and adds `decemberByConcept: { "weekly-prompt": "4.3" }`.
- **Unlock order has four days**, not three: `[approved, idea, json-ids, unvoted-ids]`, then the three readers, then `dated-note`/`chat-handoff`/`weekly-prompt`, then `locked-plan`/`text-list` on questions the learner already knows.
- **Counter-variants for every kind** (`looks`). Two were added for this conversion. `conflicts` pick 3 is two copies of a ticked sign-up sheet that disagree: it looks like ticked boxes, but Deep is right. `weekly-prompt` pick 3 is "the one-line rule" typed into every chat: it looks like a one-line recap, but the Project is right. Look-alikes stay off the first day.
- **The question line is the pack's voiced line** (`tails`). Each piece's line either names what's about to happen, floats a fix, or gives the stake. Followed blindly, the proposal is right on 42% of by-hand pieces (13 of 31). This replaces the brief's one fixed line per question.
- **Handoff box: one fact** ("What it is"); "Made from" moved under More details. Two facts put the handoff screens at 114 to 116 words.
- **Room.** The two reader boards became one "LAST MONTH'S TRIAL" board over both readers: 3 kinds × Quick / Quick + effort / Deep, minimums shown. The row of the batch in hand lights up, and today's run is boxed in its cell with a verdict strip. Next week's screen moved to the table's left end (−2.7, −2.25), so it shares the camera with the binder. The visitors appear only at the launch's end. Focus is set for every state: the four question corners, the landing spot while a result is read, the whole table during runs, the screen at the end. Zoom is 1.75 at the readers, 1.35 at the screen, 1.15 for the whole table and 1.6 elsewhere. People: Maya works the box, tray, binder and laptop; Reese works the loader and readers, and reaches to the dial on an effort move. The speaker faces you while a piece is open. At the end, both turn to the screen.
- **Stage 2** opens on last summer's list run on a normal day (TalkPlan `opening`), then four pages with three `Choices` rows each. On a replay it starts from last summer's lines (`start="old"`). Blame reads "Your list sends “row” to …".
- **Stage 3 numbers (measured).** Sound list: 30/30, 33/36 min, $1.44/$1.60, 0 unvoted out. Last summer's way: 9/30, 122 min, $1.26, 7 unvoted out, 3 lists rejected. Its parent is told "Rooftop astronomy is on this summer's calendar." The spend gap is 18¢, so the guess "which way spends less" stands. The answer is last summer's way.
- **Old saves.** A saved `wrong-format` line carries into both `locked-plan` and `text-list` (redo stays redo; anything else becomes last summer's). Missing kinds start as last summer's. A `wrong-format` day record counts for both halves (`migrateRules`, `migrateShifts` in `lib/missions/kit-table.ts`).

## 11. Critic fixes (2026-12-07)

- **Readers decided by each batch's own spot check**, not by the kind of paper. The box shows "Spot check on N · Quick a · more effort b · Deep c · Needed m of N"; the room board draws the same check with today's run boxed (`drawCheck`). Each reader kind has a counter-batch of another paper type, and the paper type alone picks right on 69%. Quick and Deep are glossed as two tiers (like Haiku / like Opus); effort is the same model's dial. Costs (2¢/3¢/6¢) are on the papers and in q-effort. The rule: the cheapest setting that meets the bar.
- **Removed**: the draft-vs-signed and the two-copies sign-up sheet variants (Deep was not defensible), the view-only link and screenshot locked plans (replaced by "Artifact, made in chat" and a look-alike "PDF, exported from a doc").
- **Cross-question pieces** (`ask`): next week's session plan on the handoff question (right: staff kit), and "Proposals for the July vote" on the catalog question (right: ideas). Per-question surface cues are now ≤67%.
- **Redrafts can come back wrong** (plain-text list, a rain note), so "redo" is never a free pass.
- The idea kind moved to 2.1 (Evaluate output fitness). Stage 2 rows are situations, not category names. A replay starts from last summer's list without the "today" tags. Stage 3's headline counts times unvoted programs got out, and the guess result names total cost (3.2).
- The 'owner' role is gone; handover items say "share the Project … with Can edit permission".
- 16 proof questions; strawman distractors replaced; the key is the strictly longest option on 3 of 14 single-answer items.

## Shared edits

- Requested 2026-12-07 (not my files; please change):
  - `lib/claude/cases/debriefs.ts` (`library-activity-kit`, implementation): "An editable Artifact can hold the staff-facing kit" contradicts the mission, which teaches that an Artifact is a poor fit for a kit several staff revise (Artifacts are personal; shared ones are view/remix). Suggest "An editable doc (a Claude doc or a Word file) can hold the staff-facing kit", and mention the effort setting and the team's Project in the observation.
  - `lib/claude/skill-notes.ts` line 19 (2.6): "Use an editable Artifact for a distinct deliverable that staff will revise" → "an editable doc staff can revise". Line 25: "verified case facts … current case details in the case itself" → "mission".
  - `lib/claude/associate.ts` `reusable-checklist` (Washington Printworks): key "An Artifact for the editable checklist" for two colleagues revising it; same contradiction. Line 154 `handoff-context` (Market Hall, claudeMemory): check it doesn't imply one person's memory reaches a colleague.
  - `lib/claude/curriculum/city-guide.ts`: `"library-activity-kit": ["3.2", "4.3"]` now under-lists the mission (it also trains 1.2, 2.1, 2.4, 3.3). Flag only.
  - Kit: "Your last choice" via `start="old"`; `Choices` radios have no aria-label per row; the phone sheet collapses over "Back to Claude"; room labels pinned at result time; the "N of 6 pieces done" counter doesn't move while a redo chain runs; "practice day, not counted" copy.

- `lib/claude/mission-experiences.ts` (`library-activity-kit`): Maya's reply now ends "next week’s team works on their own accounts: they only see what’s in the summer kit Project" (was "starts in a fresh chat that’s never seen this one").
- `lib/claude/orientations/batch-c.ts` (`library-activity-kit`): the text now names the effort setting and the team's Project (38 words). Terms: "point-of-sale", "triages", "CSV" and "database" removed; "effort setting" and "Project" added.
- `lib/claude/cases/associate.ts`: the `library-activity-kit` station is now "Prep table" (was "Program kit table"), matching the desk title.
- Glossary: nothing added ("Effort", "Projects", "Project knowledge" and "Model tier" already exist).
- Kit: no changes. The ~400 ms double-click guard (`SteadyChoices`) and the stage-3 spend guess are desk-local.
- `lib/scene/mission-rooms.ts`: unchanged. `kit: buildKitRoom` is registered unwrapped, so it already receives residents and passes its focus, zoom, staging and `drivesResidents` straight through.
- Kit requests from the 2026-12-06 play-through (not made; desk-side workarounds noted):
  - `plan-layouts.tsx` TalkPlan: the box is capped at 574px at 1440x900. On a replayed page with both the "today"/"Your last choice" tags and the unmet-kind example line, pages 1, 2 and 4 overflow by 20–40px and scroll. Desk side: tags only on replay, shortened page lines and option labels. Kit fix: let the tags share the option row's line, or drop the 92px avatar block to one line on replays.
  - Phones (375x812): room labels for the ideas tray and staff kit box overlap by about 10px in the strip above the sheet, and "Back to Claude" sits under the sheet. On the result screen the strip shows the shelves, not the landing place (the collapsed result shows it). The box rows are the phone control, so nothing is blocked; the renderer's phone framing owns the fix.
  - The desk now sets `raised` on scenes where the box is centred (stage 1 before/after the pile, stage 2 while viewing or replaying, stage 3 before and after the run). `kit-room.ts` moves its focus into the strip above the box. A kit-wide `raised` option in the renderer would replace this.
