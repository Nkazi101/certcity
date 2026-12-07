# Conversion brief: Northline Systems, "Review the order-system migration"

Pack `migration-review` (`lib/missions/packs/migration-review.ts`), mission id `release-review`, track architect-foundations (CCAR-F), scene shape `night`. Desk `components/night-desk.tsx` (still the old bottom-docked panel; it does not use `mission-frame` helpers), logic `lib/missions/night.ts` (checked by `scripts/check-night.cjs`), room `lib/scene/night-room.ts`. The room is wired directly in `lib/scene/mission-interior.ts` (lines 17, 388–389, 405, 481, 491), not through `mission-rooms.ts`. The desk is switched in `components/certcity.tsx:1109`. Local URL: `/?pathway=architect-foundations&mission=release-review`.

Prepared 2026-11-29 by reading the code and running `scripts/check-night.cjs` plus a scratch script for the night's numbers. Nothing was checked in the browser. Docs were read on code.claude.com on 2026-11-29.

**Revision 2 (2026-11-29, after critique).** `too-broad` now has its own answers and its key is a staged *plan* (honours 3.4 and 1.6 together). `alternative` has its own answers that make the files part of the decision. `context-full` and `wide-search` have their own answers with real-misconception distractors. Facts no longer repeat the key's words. Jargon is plain-words-first. `stale 1` is clearly mostly stale. New verified facts: fork + worktree behaviour, the `worktree.baseRef` default, and what survives compaction (worktrees, sessions and context-window pages, re-read 2026-11-29). §9 lists what was accepted and what was rejected.

Today's numbers (from `playRunbook`): sound rules finish the cutover at **5:00 a.m.**, 0 orders lost, Priya 63/80 min, spend $5.10/$6.00. Last shift's way finishes at **8:08 a.m.**, **120 of 120 orders lost**, 20 of 24 tasks wrong, 183 review minutes, 1,281 minutes of rework.

---

## 1. Value verdict: **ok** today, **strong** after the changes below

### What it trains

CCAR-F stays on exam guide v1.1 (`lib/claude/december-blueprints.ts:9` excludes `architect-foundations`; label "Exam guide v1.1 · November 2026", `lib/claude/blueprints.ts:37`). So there is **no December crosswalk**: old code = new code, and `skillCopy.december` stays unset. Lessons link by the same code (`lib/claude/lessons/architect-foundations.ts` has 1.6 at :344, 1.7 at :384, 3.4 at :793, 3.5 at :827, 5.4 at :1341, and all five are good).

| Pack code | Guide v1.1 name (`blueprints.ts:101–105`) | December code | Kinds that train it |
|---|---|---|---|
| CCAR-F 1.6 | Decompose complex work | none (v1.1 stays in force) | `too-broad` |
| CCAR-F 1.7 | Resume or branch a session | none | `dead-session`, `alternative`, proposed `stale-session` |
| CCAR-F 3.4 | Decide when to plan | none | `one-liner`, `sweeping` |
| CCAR-F 3.5 | Refine changes through feedback | none | `vague-feedback` |
| CCAR-F 5.4 | Manage long codebase investigations | none | `context-full`, `wide-search` |

Domains 1, 3 and 5 are 27%, 20% and 15% of the exam. The guide's "Code Generation with Claude Code" and "Developer Productivity" scenarios are exactly this mission's setting.

### What a learner gets that a practice question can't give

1. **Cost as time you can see.** Each way of working takes time on the wall, and a wrong way adds red rework that shoves everything later in that lane toward the 6 a.m. line. "Planning costs time up front, and skipping it costs more later" becomes a bar, not a sentence. Planning a typo is visibly wasteful too.
2. **One real dependency across the night.** The notes written at 1:20 decide whether the 2:04 crash costs minutes or half an hour (`night.ts:120–124`). This is the 5.4 idea that a finding only in the conversation is one compaction away from lost, played out.
3. **The old way beside yours.** All 120 orders lost and done at 8:08, against none lost and done by 5:00.

### What's missing or wrong (each has a fix in this brief)

| # | Problem | Why it matters | Change |
|---|---|---|---|
| V1 | **Seven buttons on every task** (`night-desk.tsx:339–343`), and the briefing lists all seven (`pack:563`). | Breaks rule 2. Most of the seven are plainly irrelevant to each task, so the decision is mostly elimination. | Three answers per item, each a real option for *that* item (§4). `one-liner` and `sweeping` share one set. `too-broad`, `alternative`, `context-full`, `wide-search` and `vague-feedback` each get their own. `dead-session` and `stale-session` share one set. |
| V2 | **"Plan it first" is keyed wrong on a 60-file migration.** `too-broad` says plan is wrong ("one enormous plan… review stalled", `:239`). The guide's 3.4 examples of plan-mode work include a library migration across 45 or more files (the guide PDF isn't in the repo; the lesson reproduces the example at `lessons:804`), and the repo's 3.4 lesson keys "Library migration across ~45 files" as **Plan, then execute** (`lessons:808`). | It teaches against the exam on 3.4. | `too-broad` gets its own three answers: "Make the change now" (direct), "Plan it as one change" (plan, wrong: one unreviewable diff), and the key **"Plan it in stages"** (split: the shared piece first, then a check that they fit). The key honours plan mode and decomposition together. The miss text for `plan` says what the label said: one plan, one 60-file change. |
| V3 | **A `too-broad` variant is impossible to split as written.** "Clean up all the old reference code… Nobody has a list" (`:128`). You can't split along dependencies nobody knows. The guide's answer for that is "map first" (adaptive decomposition). | It miskeys 1.6. | Change `known` to "31 files in four folders, all listed. Two folders still run at night." |
| V4 | **Forking is taught as protecting the code.** `alternative` says idea B "never touches 54a" (`:71`) and "The original is untouched" (`:294`), and the rollback variant says "The rollback idea mustn't change it" (`:150`). The docs: "Forking branches the conversation history, not the filesystem. If a forked agent edits files, those changes are real and visible to any session working in the same directory." | **Factually misleading** on 1.7. Two forked ideas editing `normalize.ts` in one checkout collide, which is exactly last shift's failure. | Make the files part of the decision. `alternative` gets its own answers: "Carry on in the saved session" (resume), **"A copy of the session, same files"** (new route `fork-shared`, the tempting wrong answer and last shift's failure), and the key "A copy of the session, own files" (`fork`: fork plus its own git worktree). The notes, consequence and exam item all say that a fork copies the conversation, not the files (§2, §4, §7). |
| V5 | **1.7's third branch is missing.** The guide and the lesson (`lessons:386`): resume when the earlier results still hold (and say which files changed), fork for two directions, and **start fresh with a summary when the earlier results are stale**. Every `dead-session` variant says "the code hasn't changed", so the learner learns "session died → resume" and nothing about checking. | That is the most-tested distinction in 1.7. | Add kind `stale-session` and route `fresh` (§4, Family B1). One decision for the user: recommended. Without it, the mission still converts, but 1.7 stays half-taught. |
| V6 | **"Move it out of the conversation" is two mechanisms under one route** (`offload` = notes file or subagent, `:44`). | 5.4 tests them as different tools for different problems (scratchpad for findings that must survive; subagent for verbose reading). They also cost very differently (a subagent sends its own requests). | Split `offload` into `notes` and `subagent` (§8 has the saved-rules migration). Now that each kind has its own answers, the fallback is cheap: keep `offload` and label it per kind ("Write the findings to a file" / "Send a helper Claude to read"). |
| V7 | **"In its own session, so it can ship or be reverted on its own"** (`:51`, `:39`, `:224`). | What ships or reverts is a commit or branch, not a session. This conflates two ideas and isn't the 3.4 lesson. | Reword (§2). |
| V8 | **The orientation describes the old workbench** ("You plan today's Claude sessions, the test table and the note…", `lib/claude/orientations/batch-b.ts:6`), and its term list contains the literal string `"[object Object]"` (`:12`). | `TalkIntro` shows the orientation as "where you are". It would describe a mission that no longer exists. | Replace the text (§4, "Copy outside the work screen"). Delete `"[object Object]"`. |
| V9 | **Nobody speaks per task. The lines often hold the answer key** ("Small one… Nothing else touches it", `:106`). There are no hints. Stage 3 is watched, with no prediction. | Rules 4 and 5. | All of §4–§6. |
| V10 | **The room has no people** (`night-room.ts`), and the residents stay on the generic loop. | Rule 6. | Priya at the wall screen approving plans; Omar at the racks for session moves and the crash (§3, §8). |

Not covered, and acceptable: 3.5's interview pattern and grouping interacting fixes; 1.6's fixed-chain against adaptive split. Exam items cover the second (§7). Interview stays in the lesson.

Premise verdict: keep it. "How should Claude Code take this on?", asked again and again against a clock, is the real day-to-day decision these five objectives describe. The timeline is the right place for it.

---

## 2. Fact check

Docs read: CLI reference https://code.claude.com/docs/en/cli-reference · Manage sessions https://code.claude.com/docs/en/sessions · Agent SDK sessions https://code.claude.com/docs/en/agent-sdk/sessions · Permission modes https://code.claude.com/docs/en/permission-modes · Subagents https://code.claude.com/docs/en/sub-agents · How Claude Code works https://code.claude.com/docs/en/how-claude-code-works · Best practices https://code.claude.com/docs/en/best-practices · Worktrees https://code.claude.com/docs/en/worktrees · Context window https://code.claude.com/docs/en/context-window. Guide-level statements are checked against the repo's guide notes (`research/D-certification-blueprint.md:22–23, 46–47, 72`) and the lessons, since the guide PDF isn't machine-readable here.

| Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|
| Plan: "Claude reads and proposes; nothing changes until you approve" | pack `:40`, note `:56`, q-plan `:325` | correct (caveat: not when bypass permissions are in the cycle) | permission-modes: "reads files, runs shell commands to explore, and writes a plan, but does not edit your source… edits stay blocked until you approve the plan" | none |
| Direct: "Claude edits it directly, in its own session" / note "Just make it, in its own session, so it can ship or be reverted on its own" | `:39`, `:51` | **misleading**: a session isn't a unit of shipping or revert | how-claude-code-works (sessions hold conversation; git holds code) | Hint: "Claude edits it straight away, no plan." Note: "The label fix touches no code and everyone knows what it should say. Make it straight away, as its own small commit. Planning it only adds a wait. The exam calls this direct execution." |
| one-liner/resume miss "It can't ship or be reverted apart from the migration" | `:224` | misleading (same conflation) | as above | "The fix went into the migration's long session and was committed with the migration's work. It can't ship tonight without it." |
| one-liner/fork miss "…with the migration's half-done edits riding along" | `:225` | misleading (the edits are on disk whether or not you fork) | agent-sdk/sessions: "Sessions persist the conversation, not the filesystem" | Unreachable after the conversion (fork isn't offered on change kinds). If it's kept for stage 2: "A copy of the migration's session made the fix, still reading the migration's plan as if it applied." |
| "Resume it by name and it carries on with everything it verified. A fresh session starts from nothing." | `:66` | correct (needs a name set with `-n` or `/rename`, or the generated title). A compacted session resumes from the compaction summary | cli-reference `--resume`: "Resume a specific session by ID or name"; sessions: "If the session was compacted… Claude continues with the last compaction's summary"; how-claude-code-works: "Each new session starts with a fresh context window" | Add the stale case: "…carries on with everything it verified, as long as that's still true. Tell it if a file changed." |
| `--resume` / `--fork-session` / `fork_session` | examTerms `:67`, `:72`, q-fork `:379` | correct (Python `fork_session=True`; TypeScript `forkSession: true`) | cli-reference `--fork-session`: "When resuming, create a new session ID instead of reusing the original"; agent-sdk/sessions | none |
| Fork: "copies its history into a new session and leaves the original alone, so idea B starts with 54a's findings and **never touches 54a**" | `:71` | **incomplete → misleading** | agent-sdk/sessions: "Forking branches the conversation history, not the filesystem. If a forked agent edits files, those changes are real and visible to any session working in the same directory"; worktrees: a worktree "gives it a separate copy of the files to edit" | "Resuming adds to a session. Forking (`--resume … --fork-session`, or `/branch` inside a session) copies its history into a new session and leaves the original's history as it was. It copies the conversation, not the files, so give each idea that edits code its own git worktree." |
| Worktree base: copy that cites `claude -w <name>` as the way to give each idea "the same starting point" | best-practices quote above; any new copy | **wrong if used that way** | worktrees ("Choose the base branch"): new worktrees branch from the remote default branch by default (`worktree.baseRef: "fresh"`). Only `"head"` branches from your current local `HEAD`, and `baseRef` can't name a branch | Say "its own git worktree at commit 54a". If a command is shown, use `git worktree add ../idea-b 54a` (worktrees, "Manage worktrees manually"). Otherwise leave the command out. |
| Fork into a worktree: does a fork made from inside a new worktree work there and leave the original alone? | q-fork, rule | **verified** (was "unverified" in revision 1) | worktrees ("Resume a worktree session"): "`--fork-session`: the forked session starts in the directory you launched Claude from, and Claude Code leaves the original session's worktree untouched"; sessions: "Resuming by name resolves across the current repository and its worktrees" | Teach the principle (copy the conversation, separate the files), not a command recipe. |
| Two terminals on one session | new: alternative/resume consequence, concept note | **verified** | sessions ("Branch a session"): "If you resume the same session in two terminals… both write to one transcript. When you resume that session later, messages from one of them can be missing. To keep both conversations, add `--fork-session`" | Use it in the `alternative` concept note in place of the vaguer "tangled in its history". |
| fork correct result "The original is untouched" | `:294` | incomplete (as above) | as above | "Idea B started from a copy of the session's findings, with its own copy of the files (a git worktree). Its edits never met idea A's." |
| Rollback variant "The rollback idea mustn't change it" | `:150` | misleading: a fork alone doesn't protect the prep work's files | as above | Facts rewritten in §4 (the cutover runs from this folder at 1 a.m.; the rollback idea rewrites the cutover scripts). |
| Compaction "keeps a summary, not the details" | note `:76` | correct in spirit, slightly absolute | how-claude-code-works: "The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost" | "Compaction keeps a summary, and details can drop out of it." |
| What survives compaction | all `context-full` and `wide-search` consequences | **verified, with a limit** | context-window ("What survives compaction"): the plan Claude wrote in plan mode is "Re-injected from disk"; Claude Code "re-reads up to five" of the files it read or edited, most recently modified first; everything else in the conversation is summarized | Ruled-out theories, verified findings and the list of files still to check live only in the conversation, so the `context-full` consequences hold. **No text may say a plan-mode plan is "summarized away".** Pack `:270`, `:273` and q-subagent (a) rationale `:397` say "the cutover plan got summarized away". Change them to "buried" (crowding, not loss). |
| `/compact` with focus instructions | new `context-full` distractor | **verified** | sessions: "`/compact [instructions]`: replace history with a summary, optionally focused on what you specify"; context-window: "The summary keeps what you choose instead of what the automatic pass guesses is important" | It's a real, documented practice, so it's a fair distractor. It loses here only because the facts say the work runs for hours more and someone else takes it over (§4). |
| Sessions are local to one machine | not used on screen | verified | agent-sdk/sessions: "Session files are local to the machine that created them" | Kept out of the mission. Noted in case a variant mentions a laptop handover. |
| q-notes rationale (b) "open files and ruled-out theories get lost" | `:386` | overstated | as above | "…details such as which files are still unchecked, and the ruled-out theory, can drop out of the summary." (Avoid "open files": Claude Code re-reads up to five recently read files after compaction.) |
| Notes file "survives /compact" | examTerm `:77` | correct (it's a file on disk; the guide's scratchpad technique) | how-claude-code-works (compaction rewrites the conversation only); lesson 5.4 | none |
| Subagent "works in its own context… bring back the files it found and what it couldn't check" | `:81`, q-subagent `:398` | correct. Name the built-in Explore subagent, and say a regular subagent starts empty | sub-agents: "Each subagent starts with a fresh, isolated context window. It doesn't see your conversation history… Claude composes a delegation message that summarizes the task"; "The exception is a fork, which inherits the parent conversation"; Explore: "A fast, read-only agent… Write and Edit are denied", with quick / medium / very thorough levels | Rule after the right move: "a regular subagent starts empty, so the exact scope goes in what Claude hands it". Never call the session copy (`--fork-session`) a "fork subagent", and never call a subagent a fork. The docs use "fork" for both, and this mission teaches only the session fork. |
| "Reading four hundred files in the main session buries the plan" | `:81`, wide-search misses `:270–274` | correct as a guide-v1.1 claim. Current docs say running out is rare with 1M windows; subagents still keep "noisy output out of your way" and cost tokens | best-practices: "Running out of context is rarely the problem anymore. Subagents are still great for… keeping noisy output out of your way"; "every subagent sends its own requests" | Prefer "buried" to "filled up" in miss texts (§4). Keep `routeCents.subagent` the highest: the docs confirm the token cost. |
| Refine: "Send back the input that fails and the result you expect, or a failing test, and iterate until it passes" | `:86`, `:45` | correct | best-practices: "write a failing test that reproduces it, then fix it"; "after two failed corrections run `/clear` and write a better prompt" | none |
| Decompose "along what depends on what… shared piece tested through every caller, then a pass that checks they work together" | `:61`, q-split `:338` | correct (guide 1.6: local passes plus an integration pass) | lessons 1.6 (`:345–381`); D-blueprint `:22`; best-practices `/batch` "splits the work into 5 to 30 units and shows you the plan" | none |
| too-broad/plan miss "Claude wrote one enormous plan for the whole system" | `:239` | **contestable** (plan-then-execute is the guide's answer for big migrations; see V2) | lessons 3.4 table (`:808`); guide 1.6 (per-part passes plus an integration pass, D-blueprint `:22`) | The answer is now labelled "Plan it as one change". Miss: "One plan covered all 60 files, and they went in as one change. Priya's review gave up at file 23." The key "Plan it in stages" is plan *and* decomposition. |
| Crash recovery "The notes weren't written at 1:20, so the resumed session spent half an hour re-checking what it had already ruled out." | `night.ts:123` | correct mechanism (a resumed session continues from the compaction summary) | sessions ("What a resumed session restores") | "…so the resumed session, working from its compacted summary, spent half an hour re-checking what it had already ruled out." |
| q-fork key "Resume migration-54a with --fork-session once per idea, each named… 54a stays untouched" | `:375` | **incomplete**: the stem says last shift couldn't tell which *edit* broke the run, so the files matter | agent-sdk/sessions; worktrees ("Resume a worktree session": a fork "starts in the directory you launched Claude from" and leaves "the original session's worktree untouched") | Rewritten in §7: one fork per idea, each started from its own git worktree at commit 54a. **Verified.** The item still names the principle, not a command sequence. |
| q-resume key "Resume `migration-54a` by name with --resume" | `:364` | correct | cli-reference `--name`: "You can resume a named session with `claude --resume <name>`" | none |
| q-resume (c) rationale, q-subagent (d) "the copy starts with the same long history" | `:363`, `:400` | correct | how-claude-code-works: "Forking… copies the history into a new session ID" | none |
| Other exam items (q-direct, q-split, q-callers, q-notes key, q-feedback, q-red) | `:310–428` | correct | lessons 1.6, 3.4, 3.5, 5.4; best-practices | Rewrites in §7 are for shape, not facts. |
| Guide glossary "--fork-session starts from a copy so the original stays untouched" | `lib/glossary/claude.ts:83` | incomplete (same as V4) | agent-sdk/sessions | "…starts from a copy of the conversation, so the original's history stays as it was. Files aren't copied." |
| Orientation "You plan today's Claude sessions, the test table and the note for whoever continues." | `orientations/batch-b.ts:6` | outdated (old workbench) | n/a | §4, "Copy outside the work screen". Also delete the term `"[object Object]"` (`:12`). |
| Proposed `stale-session` rule: "When most earlier reads are stale, start a new session from a written summary of what still holds" | new | correct as guide 1.7 (lessons 1.7 `:417`, `:422`); the docs are consistent but not direct | best-practices: "Once SPEC.md exists, start a fresh session to build from it"; "`/clear` plus one new prompt that folds in what you learned works better"; sessions: a resumed session restores "the messages, tool calls, and results" | As written in §4. **Do not cite** the agent-sdk "often more robust" line as support: it's about resuming across hosts. |
| "A resumed session trusts its old reads" | stale-session hint, concept note | **unverified against the docs** (guide-level wording; the lesson says "Claude trusts them", `lessons:417`) | sessions: a resume restores the old tool results, and the docs never say "trusts" | Keep it as guide wording, but say it as what happens: "a resumed session still has its old reads of those files, and works from them". |

---

## 3. What the room shows and must keep

**Way of answering:** way 6, "cost is part of the answer" (`mission-map.md`, Synthesis table). Every answer carries its minutes on the wall, and the result is a bar on the timeline. The answers are not places, so this mission does **not** use `RoomChoices`: the box holds three direct answers, and the room shows what the choice did.

**What the room carries of the lesson**
- **The wall screen** (`night-room.ts:59–61, 90–129`): a canvas of three lanes from 20:00 to 07:00. Bars are green (right) or amber (work), red for rework, with the 06:00 line and the needle. This is the consequence: a wrong approach puts red behind the bar and pushes the next task in the lane later. **Keep it as the run line in all three stages.**
- **Three racks** (IMPORT, RECONCILE, BILLING; `:31–56`), one Claude Code session per lane. Their lights are amber while running, red on rework, green when done, dark when the session dies at 2:04. Keep.
- **The ORDERS shelf** (`:68–80`): 24 boxes of five orders. Boxes vanish as orders are lost. Keep: it's the stake.
- **The wall clock and the alarm** (`:63–66, 82–85, 168`). Keep.

**What must survive the conversion**
1. The clock fixes the order: tasks reach the wall on their slot, and lateness carries forward in a lane.
2. Each answer shows its time cost before you pick it, and results speak in minutes and orders.
3. The 1:20 notes → 2:04 crash dependency in stage 3, and the old way beside yours.

**People's actions (new; the room drives its residents, `drivesResidents: true`)**
Resident 0 is Priya Shah, resident 1 is Omar Wells (`mission-experiences.ts:66–69`).
- **Priya** stands at the wall screen while a task is waiting. After `plan`, `split` or `refine`, she does a short "approve" beat: she faces the screen and plays a talking idle (`act("Idle_Talking_Loop")`) for about 2 s. After a wrong move that loses orders she turns to the ORDERS shelf.
- **Omar** sits at the desk (as now) for change kinds. After `resume`, `fork` or `fresh`, he walks to that lane's rack and works it (`work(phase, "type")`) while the bar runs. At 2:04 in stage 3 he walks fast to the RECONCILE rack as the alarm pulses, and stays there until the recovery bar ends.
- **Notes board (new, small):** a canvas panel beside the racks titled "NOTES · migration-handoff.md". After a `notes` move it shows three headed lines (Verified / Ruled out / Still open). Before that, or after a wrong move on `context-full`, it shows "Nearly there." At 2:04 the camera passes it on the way to the RECONCILE rack, so the learner sees what the recovering session had to read.
- **Subagent strip (new, small):** a thin LED strip labelled "HELPER" on top of the BILLING rack. It runs blue for the length of a `subagent` move while that lane's rack stays calm. That is the reading happening somewhere else.

**One distinct beat per move (new).** Without these, every mistake shows the same red bar. The room would explain the cost but not *which* move happened. Each is cheap: a light, a small canvas or one resident action.
- `plan`: Priya holds a sheet up at the wall (the talking idle, plus a small plane mesh in her hand) and the bar shows a grey "waiting for approval" head before the amber work.
- `split`: the bar is drawn as three segments with a thin tick between them, and a short green "check" segment at the end.
- `direct`: no beat. The bar starts at once, which is the point.
- `resume`: the lane's rack light comes back on in the colour it had.
- `fork`: a second, smaller LED lights beside the rack's own, labelled "COPY". A thin line on the floor runs to a second small crate labelled "OWN FILES".
- `fork-shared`: the second LED lights with no crate. On a miss, both LEDs flash red together: two ideas in one set of files.
- `fresh`: the rack light goes dark, then relights white.
- `notes`: the notes board fills (above).
- `subagent`: the helper strip (above).
- `refine`: three small dots on the wall bar's label turn from red to green one at a time (the failing tests passing).

---

## 4. Stage 1 design (layout A, `TalkHand`)

**Story settings:** `title: "Tonight"`, `open: "Start tonight's migration"`, `nextLabel` unset (items are named after people), `watch: "Watch the wall: red is rework, and it pushes the rest of that lane later."`, `inRoom: false`, no `more` (the fixed vocabulary is **not** the lesson here).

**Speaker:** the ticket's customer (`ticket.customer`). Role "Engineering lead" for Priya Shah, "Release engineer" for Omar Wells, and "Engineer" for everyone else. The pack's `people` list has no roles; add a desk-local `roleOf(name)`. The line comes from a new per-variant field `say` (replacing `line` in the story; keep `line` for the old panel). Every line says **who is about to do what**: Claude is about to do something.

**Answer order:** a stable shuffle per item id (copy `arranged()` from `lib/missions/handover-binder.ts`), so position doesn't leak. **Cost on each answer:** `detail` ends with ` · N min`, where N = `approachMinutes[route]` (`night.ts:24`), as `priced()` does in `handover-binder-desk.tsx:142`.

**Readings (numbers line):** `{ label: "Night", value: clock(now) }`, then `{ label: "Rework", value: "N min", bad: true }` once there is any, then `{ label: "", value: "N orders lost", bad: true }` once there are any. Compute them from `playNight` over the moves so far (§8).

**Box shape for every kind:** `kind` (the label), `headline` (the one large thing), at most two `lines` (facts) and `papersLabel: "More details"`. The papers are the pack's papers plus "The task" (Task id, the session).

**Plain words first, then the term (rule 3).** On every work screen: "places that use it" (glossary term: caller), "the shared reference cleaner (normalizeRef)" on first mention in a line, "a copy of the session" (fork), "its own copy of the files" (git worktree), "squeezes the chat into a summary" (compaction), "a helper Claude that starts with an empty memory" (subagent). The exam term appears only in the rule after a right move and in the concept note. The words "case", "caller", "commit", "worktree" and "compaction" never appear in an answer label.

**No word matching (rule 2).** A fact states the situation: who continues, how big the reading is, what else is editing the same files. It never repeats an answer's words. The check: for each variant row below, no content word of four or more letters in the facts appears in the key's label or detail unless it also appears in a wrong answer. Each table was re-checked against its set on 2026-11-29.

### Family A1: changes whose risk is the unknown (`one-liner`, `sweeping`)

**Question:** "How should Claude take this change on?"

| Label | Detail | Route | Real term (said in the result's rule) |
|---|---|---|---|
| Make the change now | Claude edits it straight away · 5 min | `direct` | direct execution |
| Look first, then decide | Reads and proposes, no edits · 20 min | `plan` | plan mode |
| Do it in stages | Shared piece first, checked together · 15 min | `split` | task decomposition |

**Box:** `kind: "The change"`, `headline: task.title`, facts `["Touches", where]` and `["What we know", known]`.

| Kind · variant | `say` | `known` |
|---|---|---|
| one-liner 0 | Claude's about to change the order label from “Ref” to “Order ref”. Support asked for it. | (keep) Text only. No code reads it. |
| one-liner 1 | Claude's about to fix a typo in the cutover checklist everyone's reading tonight. | (keep) |
| one-liner 2 | Claude's about to turn the import's logging up for tonight. Omar asked for it. | (keep) |
| one-liner 3 | Claude's about to rename the “Lookup” button to “Find order”. | (keep) |
| sweeping 0 | Claude's about to change what the shared reference cleaner (normalizeRef) gives back for blank references. | **Two places that use it are found. Three files nobody has opened.** |
| sweeping 1 | Claude's about to switch every order reference to the new NL2- prefix. | (keep) |
| sweeping 2 | Claude's about to move reference parsing out of the import job. | **Two places that read it are known. Two files never opened.** |
| follow-up (after a right `too-broad` answer) | The stages are agreed. Claude's about to start the first: the shared reference cleaner. | `firstPiece`, kind `sweeping`: "Two places that use it are found. Three files nobody has opened." The first stage is planned on its own, which fits "plan it in stages". |

**Hints (where to look, then the rule):**
- one-liner: "Read “What we know”. Could this change break anything you can't see on the screen?" / "A small change that nothing depends on is just made. Planning it only adds a wait."
- sweeping: "Read “What we know”. Does anyone know everything that uses this?" / "A change is only safe to make once you know everything it touches. Until then, nothing should be edited."

**Rule after a right move (`rightRule`):**
- one-liner: "Small and known, so it's made straight away. The exam calls this direct execution."
- sweeping: "Nobody knows every place that uses it, so Claude maps them and proposes before any edit. That's plan mode."

**Consequence texts** (pack `consequence` `done` and `wrong`; the minutes and stakes stay):
- direct ✓: "Made straight away. It shipped on its own in minutes."
- plan ✓: "Claude looked first: it found every place that uses it and proposed an approach. Priya approved it, then the edits began."
- one-liner/plan: "Claude looked first at a one-line change. It waited forty minutes for a plan and an approval."
- one-liner/split: "A one-line change became three stages. Nobody could tell which one shipped it."
- sweeping/direct: "Made straight away, before anyone found every place that uses it. The nightly reconcile dropped orders it couldn't match."
- sweeping/split: "Cut into stages before anyone knew what used it. A place nobody found dropped orders."

**Concept notes (shown on a miss; plain words first, then the term):**
- one-liner: "The label fix touches no code and everyone knows what it should say. Make it straight away, as its own small commit; planning it only adds a wait. The exam calls this direct execution."
- sweeping: (keep `:56`, then add) "That's plan mode: Shift+Tab, `/plan`, or `claude --permission-mode plan`."

### Family A2: a change that is known but huge (`too-broad`, its own answers)

The key is a **staged plan**. That honours the guide on 3.4 (plan mode for a big migration) and on 1.6 (decompose, then check the parts together). The wrong `plan` answer says what goes wrong: one plan, then one change nobody can review.

**Question:** "How should Claude take this change on?" (the same words as A1, so the learner doesn't see a new kind before reading the facts)

| Label | Detail | Route | Real term |
|---|---|---|---|
| Make the change now | Claude edits it all now · 5 min | `direct` | direct execution |
| Plan it as one change | One plan, one big change · 20 min | `plan` | plan mode, applied as one pass |
| Plan it in stages | Shared piece first, checked together · 15 min | `split` | task decomposition (planned) |

The key is the shortest label. Each detail is 5 words before the minutes.

**Box:** facts `["Touches", where]` and `["What we know", known]`. `known` states the size and the review limit. It never says "stages", "parts" or "one change".

| Kind · variant | `say` | Touches | What we know |
|---|---|---|---|
| too-broad 0 | The ticket says “migrate the order system”. Claude's about to start. | Import, reconcile, billing, lookup: about 60 files. | Everything that uses the cleaner is found. Priya reviews 15 files a sitting. |
| too-broad 1 | Claude's about to move all eleven order screens to the new reference tonight. | 11 screens, 34 files. | All 11 are listed, and every one reads through order lookup. |
| too-broad 2 | Claude's about to remove the old reference code. All of it. | 31 files in four folders. | All 31 are listed. Two of the folders still run at night. |

"Last try: one 60-file change; review gave up at file 23" moves to More details as "Last try", and into hint 1 for stage 2. It isn't a fact on the work screen, because it would point straight at the answer.

**Hints:** "Read “What we know”. Is anything still unknown, or is the problem the size?" / "Planning is right for big work. But someone has to be able to review what comes out of the plan."

**Rule after a right move:** "Known but huge: plan it as stages someone can review, the shared piece first, then a check they fit. That's task decomposition, agreed in plan mode."

**Consequence texts:**
- split ✓: "Planned in stages: the shared reference cleaner first, then each stage, then a check they fit. Priya reviewed one stage at a time."
- too-broad/direct: "Made straight away as one 60-file change. Nobody could review it, and the import lost orders mid-run."
- too-broad/plan: "One plan covered all 60 files, and they went in as one change. Priya's review gave up at file 23."

**Concept note:** "Everything that uses the reference cleaner is already found, so the problem is size, not the unknown. Planning is right, but a plan carried out as one 60-file change can't be reviewed. Plan it in stages along what depends on what: the shared cleaner first, tested through every place that uses it, then each stage, then a pass that checks they work together. The exam calls this task decomposition."

### Family B1: picking a saved session up (`dead-session`, proposed `stale-session`)

**Question:** "Where should Claude carry on from?"

| Label | Detail | Route | Real term |
|---|---|---|---|
| Pick the saved session back up | Same chat and findings · 5 min | `resume` | `claude --resume <name>` |
| Work in a copy of it | Its history copied, original kept · 10 min | `fork` | `--fork-session` (SDK `fork_session`) |
| Start a new session | From a written summary · 10 min | `fresh` (new; without the new kind, map it to `direct` with detail "Nothing carried over · 5 min") | a fresh session with an injected summary |

**Box:** `kind: "Session · <session>"` (not "Saved session": "saved" would echo the `resume` label). The `headline` is what the session holds (from the saved paper). Facts `["Since it stopped", …]` and `["Next", …]`.

| Kind · variant | `say` | headline | Since it stopped | Next |
|---|---|---|---|---|
| dead 0 | The reconcile session died when the build machine restarted. Claude's about to carry on. | Two paths checked. Timezone theory ruled out. Stopped on ledgerSync.ts. | No code has changed. | Finish ledgerSync.ts. |
| dead 1 | My laptop slept and the billing session closed. Claude's about to finish the exports. | Nine of twelve export files checked, each with its finding. | Nothing merged. | The last three files. |
| dead 2 | The VPN dropped and the lookup session went with it. Claude's about to carry on. | orderLookup.ts traced to the reference cleaner. Caching checked. | Code unchanged. | The error paths. |
| dead 3 (new, optional) | The reconcile session stopped at ten. Claude's about to pick it back up. | Both places that use it traced. Ledger mapping checked. | One file changed: a one-line fix in ledgerSync.ts. | The reconcile check. |
| stale 0 (new) | The billing session stopped on Friday. Claude's about to pick it up. | Nine of twelve export files checked. | A refactor has since rewritten seven of those nine. | The last three files. |
| stale 1 (new, **rewritten**) | The lookup trace is from last week. Claude's about to finish it. | 14 files read: lookup traced to the reference cleaner, caching checked. | A refactor rewrote 11 of those 14 and moved the cache into a new folder. | The error paths. |

Word check: "summary", "copy", "history", "original" and "found" appear in no fact, and the kind label avoids "saved". "Still holds" is gone from stale 0's facts.

Dead 3's correct result: "It picked up where it stopped, and was told the one file that changed, so it re-read just that." Its rule is the same as dead's, plus "…and tell it what changed."

**Hints:**
- dead-session: "Read “Since it stopped”. Is what the session found still true?" / "A saved session whose findings still hold is picked back up as it is. Starting over throws the findings away."
- stale-session: "Read “Since it stopped”. Are the files it read still the files in the code today?" / "A session that picks up keeps its old reads and works from them. When most of those files were rewritten, carry over only what's still true."

**Rule after a right move:**
- dead-session: "Its findings still hold, so it carries on where it stopped. That's resuming a named session: `claude --resume migration-54a`."
- stale-session: "Most of what it read has been rewritten. A new session from a short summary beats picking up one full of out-of-date reads. If only a file or two changed, pick it up and say which."

**Consequence texts:**
- resume ✓: "It picked up where it stopped, with everything it had already checked."
- fresh ✓ (stale): "A new session started from a summary of the two findings that still hold, and re-checked the seven rewritten files."
- dead/fresh (new, minutes 5): "A new session started from a summary and re-checked both paths before trusting it. Nothing had changed."
- dead/fork (keep `:249`).
- stale/resume (new, minutes 8, `stake: true`): "It picked up working from its Friday reads. Seven of those files were rewritten since; its fix aimed at code that's gone, and exports dropped orders."
- stale/fork (new, minutes 7): "The copy carried the same out-of-date reads and worked from them just the same."
- Without `stale-session`, the third answer maps to `direct`. Reword dead/direct (`:246`): "A new session started with nothing carried over. It re-read both paths and re-tested the timezone theory."

**Concept note for `stale-session`:** "The session's history is still there, but most of the files it read have been rewritten since, and picking it up brings those old reads back. Start a new session from a written summary of what's still true, and list the changed files to check again. (If only a file or two changed, pick it up and tell it which ones.)" `examTerm: "Start fresh with a summary when earlier results are stale"`, objective 1.7.

### Family B2: a second idea from a trusted session (`alternative`, its own answers)

The decision now includes the files, because that is what went wrong last shift. A copy of the conversation alone doesn't keep two ideas' edits apart.

**Question:** "Where should the new idea run?"

| Label | Detail | Route | Real term |
|---|---|---|---|
| Carry on in the saved session | The new idea joins it · 5 min | `resume` | `--resume` |
| A copy of the session, same files | History copied, same folder · 10 min | `fork-shared` (new) | `--fork-session` alone |
| A copy of the session, own files | History and files copied · 12 min | `fork` | `--fork-session` from its own git worktree |

Labels are 29, 33 and 32 characters, so the key isn't the longest. `fork` costs 2 minutes more, because a new worktree is a fresh checkout that needs setting up (worktrees: "A worktree is a fresh checkout, so initialize your development environment there").

**Box:** `kind: "Session · <session>"`, the `headline` is what the session holds, and facts `["Running now", …]` and `["The new idea", …]`. The facts say what is editing which file. They never say "copy", "own" or "folder".

| Kind · variant | `say` | headline | Running now | The new idea |
|---|---|---|---|---|
| alternative 0 (**rewritten**) | Idea A runs in a copy of 54a. Claude's about to start idea B. | Tests green. Both places using the cleaner traced. | Idea A, editing normalize.ts. | Idea B rewrites normalize.ts too. |
| alternative 1 | Priya wants a second take on the ledger mapping. Claude's about to try one. | Mapping traced end to end, checked against last night. | The first take, editing ledgerSync.ts. | A second take that changes ledgerSync.ts. |
| alternative 2 | Claude's about to try a rollback idea, starting from the prep session we trust. | Cutover steps checked in order. Dry run passed at 6 p.m. | The cutover runs from these scripts at 1 a.m. | A rollback that rewrites the cutover scripts. |

The 54a ambiguity is gone from the work screen: the box names the *session* (`migration-54a`), and the labels say "the session". "Commit 54a" appears only in More details ("Code: commit 54a, all tests green"), where the glossary's `commit-54a` entry explains it.

**Hints:** "Read “Running now”. What else is changing the same file?" / "A copy of the conversation keeps the two histories apart. Ask what keeps the two sets of edits apart."

**Rule after a right move:** "The new idea started from a copy of the session (a fork: `--fork-session`, or `/branch` inside a session) with its own copy of the files (a git worktree at the same commit). A fork copies the conversation, not the files."

**Consequence texts:**
- fork ✓: "Idea B started from a copy of the session's findings, with its own copy of the files. Its edits never met idea A's."
- alternative/fork-shared (new, minutes 8): "Both copies edited normalize.ts in the same folder. The nightly run broke, and nobody could tell which idea did it."
- alternative/resume (reword `:257`): "Idea B went into the trusted session itself. It now holds B's turns too, and B's edits landed on the file idea A was changing."

**Concept note:** "Picking a session up adds to it. A copy (a fork: `claude --resume <name> --fork-session`, or `/branch` inside a session) starts a new session from the same history and leaves the original as it was. Two terminals that pick up the *same* session both write to one transcript, and messages from one can go missing. But a fork copies the conversation, not the files: two copies in one folder edit the same normalize.ts. Give each idea its own git worktree at the same commit." `examTerm: "Fork a session to explore alternatives from a shared baseline"`, objective 1.7.

### Family C1: findings that must outlast the session (`context-full`, its own answers)

Every variant now has two deciding facts: the work goes on for hours more (so one summary won't last), and someone else takes it over.

**Question:** "What should Claude do now?" (the facts carry the hours and the handover)

| Label | Detail | Route | Real term |
|---|---|---|---|
| Compact now, naming what to keep | Keeps what you name, once · 5 min | `direct` | `/compact` with focus instructions |
| Name the session for whoever's next | The next person reopens it · 5 min | `resume` | `/rename`, then `claude --resume <name>` |
| Write the findings to a file | Under headings, saved on disk · 10 min | `notes` (new) | a scratchpad file |

The key is the shortest label. "Compact" is the one jargon word in a label, and its detail explains it in plain words. The glossary entry `compaction` already covers `/compact`.

**Box:** `kind: "Session · <session>"`, `headline` is how long and how full the session is, facts `["Only in the chat", …]` and `["Coming up", …]`. The notes file's current text ("Nearly there.") goes under More details, so the box doesn't point at the key.

| Kind · variant | `say` | headline | Only in the chat | Coming up |
|---|---|---|---|---|
| context-full 0 | This trace has been open for hours and it's nearly full. Omar takes it over at six. | reconcile-trace · open 3 h · nearly full | Two paths checked, one theory ruled out, three still to open. | Hours more tracing. Omar takes over at six. |
| context-full 1 | Claude's about to keep the billing trace going past midnight. | billing-trace · open 4 h · nearly full | Everything it has learned since nine. | Full again twice by 2 a.m. Then Sofia takes over. |
| context-full 2 | Shift change in twenty minutes, and the lookup trace runs till morning. | lookup-trace · open 2 h · two-thirds full | What's checked and what's open. | Ken takes it at the shift change and works it all night. |

**Hints:** "Read “Coming up”. How long will this run, and who carries on?" / "Anything only in the chat lives in one summary at a time, and each summary can drop details. What still exists after several summaries and a new person?"

**Rule after a right move:** "Checked, ruled out and still open, written in a file: it outlasts every summary and the handover. That's a scratchpad file. A summary, even a focused one, stays inside the session."

**Consequence texts:**
- notes ✓ (`:297`, keep): "The notes file now lists what's checked, what's ruled out and what's still open. Nothing was redone."
- context-full/direct (reword `:262`, minutes 6): "It compacted with the findings named. Two summaries later the ruled-out theory had dropped out, and Omar tested it again."
- context-full/resume (new, minutes 6): "Omar picked the session up by name at six. By then it had been summarized twice, and the ruled-out theory was gone from it."

**Concept note:** "A long session gets squeezed into a summary when it fills up (compaction), and details can drop out of it each time. A focused `/compact` keeps more, once. Picking the session up later brings back the latest summary, not everything before it. What must survive hours of work and a handover goes in a file: checked, ruled out, still open. The exam calls this a scratchpad file." Sources: sessions ("What a resumed session restores"), context-window ("What survives compaction").

### Family C2: reading too big for the session (`wide-search`, its own answers)

**Question:** "Where should this reading happen?"

| Label | Detail | Route | Real term |
|---|---|---|---|
| Read it all in this session | Every file read here · 5 min | `direct` | |
| Search in a copy of this session | A copy does the reading · 10 min | `fork` | `--fork-session` (a copy starts just as full) |
| Send a helper Claude to read | Starts empty, returns the answer · 10 min | `subagent` (new) | a subagent (the built-in Explore subagent) |

The key is the shortest label. "Answer" in its detail isn't in any fact. The `fork` distractor is the real misconception from q-subagent (c): a copy brings the whole long history with it.

**Box:** facts `["The session holds", …]` and `["What's wanted", …]`. Each "What's wanted" fact is a size, not a promise of "a list".

| Kind · variant | `say` | kind / headline | The session holds | What's wanted |
|---|---|---|---|---|
| wide-search 0 | Claude's about to read all 420 of these. | The search · 420 files in 6 packages read the order reference | The cutover plan and hours of decisions. | About 30 files that really use it. |
| wide-search 1 | Claude's about to go through 900 search hits for parseRef to find the real users. | The search · 900 matching lines for parseRef | The cutover plan, mid-way. | The dozen places that really call it. |
| wide-search 2 | Claude's about to read every schedule file to see what runs between 1 and 3 a.m. | The search · jobs/, schedule files, 3 services | The cutover plan. | Which jobs run in those two hours. |

**Hints:** "Compare the size of the reading with the size of what's wanted." / "Reading that would bury the session shouldn't happen inside it, or inside anything that starts as full. Only what's wanted needs to come back."

**Rule after a right move:** "The reading stayed in the helper's own context; only the answer came back. A regular subagent starts empty and sees only what Claude hands it, so the exact scope goes in that hand-off. Claude Code's built-in Explore subagent is read-only and made for this."

**Consequence texts:**
- subagent ✓ (`:296`, keep).
- wide-search/direct (reword `:270`): "It read 420 files in the session. The cutover plan got buried under them, and it began mixing up which files it had checked."
- wide-search/fork (new, minutes 7): "The copy started with the same long history, then read 420 files on top. The plan got buried there too, and the list came back muddled."
- Remove wide-search/notes and wide-search/resume from the stage-1 path. The stage-2 page offers only this set. Keep `:273` only if `check-night` still loops over every route (§8), reworded to "buried".

**Concept note:** (keep `:81`, then add) "A regular subagent starts with an empty context and sees only the task Claude writes for it, so put the exact scope in that task. A copy of the session (`--fork-session`) is not a subagent: it starts just as full."

### Family D: review feedback (`vague-feedback`)

**Question:** "What should go back to Claude?"

| Label | Detail | Route | Real term |
|---|---|---|---|
| The comment, as the reviewer wrote it | Claude works out what “robust” means · 5 min | `direct` | |
| A plan for a rewrite, first | Priya sees every change before it's made · 20 min | `plan` | |
| The failing inputs and expected results | As tests Claude reruns until they pass · 15 min | `refine` | test-driven refinement |

**Box:** `kind: "Review comment · <where>"`, `headline: “<comment>”`, facts `["Open bugs", known]` and `["The contract says", "Missing → absent. Blank → invalid. Others trimmed, upper-case."]`. For variant 2, use `["Seen in the export", "NL-0042 went out as “nl-0042 ” with a trailing space."]` in place of Open bugs. The contract paper goes under More details.

**`say`:** v0 "The reviewer left one line on my normalizeRef diff. Claude's about to act on it." · v1 "One-line review on the ledger mapping. Claude's about to make the fix." · v2 "Review on the export change just says “tighten it”. Claude's about to."

**Hints:** "Read the comment. Could Claude tell from it which input fails?" / "Feedback Claude can act on names an input and the result expected, ideally as a test that fails now."

**Rule:** "Concrete inputs and expected results, as failing tests Claude reruns. That's test-driven refinement."

**Consequence texts:** direct (`:278`, keep: "Claude added general checks to “make it robust”. Blank references still went to the ledger, and those orders were lost."). plan (reword `:279`): "Claude wrote a rewrite plan. Review time went on a plan nobody asked for, and blanks still got through." refine ✓ (keep `:298`).

### Copy outside the work screen

- **Orientation** (`orientations/batch-b.ts:6`): "Northline is moving its order system to a new order reference overnight, and Claude Code does the work. Each lane on the wall is one Claude Code session: a saved conversation tied to the project folder, which can be picked up again later. As the clock reaches each task, someone tells you what Claude is about to do, and you decide how it takes it on." (63 words. The session definition follows the docs: "a saved conversation tied to a project directory", https://code.claude.com/docs/en/sessions.) Delete `"[object Object]"` from `terms`, and add "session", "normalizeRef" and "worktree" to `terms`.
- **`guide.hand.goal`**: "As the clock reaches each task, decide how Claude Code takes it on, so nothing is redone and no orders are lost."
- **`guide.hand.steps`**: "Someone tells you what Claude is about to do." / "Read the box: the change, the session or the comment, and the facts under it." / "Pick how Claude goes on. Every way costs time on the wall; a wrong one costs more later." / "Watch the wall: red is rework, and it pushes the rest of that lane later."
- **`guide.hand.talk[1]`** (replaces the seven-move list at `:563`): "When the clock reaches a task, someone tells you what Claude is about to do, and you choose how it goes on. Each way takes time on the wall." The reply stays.
- **`returning`**: "Another evening of the migration. Tasks reach the wall as the clock runs; you decide how Claude takes each one on."
- **`copy.unlock["dead-session"]`** (with `stale-session`): "New today: sessions run overnight now. Some don't make it to morning, some are days old, and some ideas need trying side by side."
- **`practise` (skill copy):** one-liner "a small, known change"; sweeping "a change where nobody knows everything that uses it"; too-broad "a change too big for one pass"; dead-session "a session that stopped"; alternative "a second idea from a trusted session"; stale-session "a session whose files have changed"; context-full "findings about to be lost"; wide-search "a search that would bury the session"; vague-feedback "a vague review comment".

---

## 5. Stage 2 design (layout A, `TalkPlan`): "The runbook"

One setting per kind, in unlock order (8 pages, or 9 with `stale-session`). Each page's `options` are **that kind's answers from stage 1** (`answerSet`, §8) (same labels and details with minutes). `today` is the old way (`replacedRoute`). `sample` is the pack's `rules.kinds[].sample`, shown as the stage-1 box for kinds the learner hasn't met (day one covers only Family A). `skill` is the objective. `hints` has one pointer back to the night by hand. `room` is "the wall" for every page. `onView(kind)` makes the wall screen outline that kind's bars from the last run (an optional `highlight` on `NightScene`).

| id | name (plain · real term) | line (Priya) | question | hint |
|---|---|---|---|---|
| one-liner | Small, known changes · direct execution | Label fixes, typos, one setting. They come up all night. | How should Claude take on a small change nothing depends on? | Think of the label fix: did anything depend on it? |
| sweeping | Changes with unknown callers · plan mode | Shared code where nobody knows every caller yet. | How should Claude take on a change whose callers aren't all known? | Remember the change to normalizeRef. What did nobody know yet? |
| too-broad | Changes too big to review at once · task decomposition (planned) | Whole-system tickets: everything that uses the code is known, far too much for one review. | How should Claude take on a change that's known but huge? | The last try was one 60-file change. Where did review give up? |
| dead-session | A session that stopped · resume (`--resume`) | Sessions die at night: restarts, sleep, dropped VPNs. Usually the code doesn't move. | A session stopped and nothing changed since. Where does Claude carry on from? | What did the session that died at 2:04 still hold? |
| alternative | A second idea from a trusted session · fork plus a git worktree | Priya wants second ideas tried from a session we trust, while the first is still running. | A second idea edits the same file as one already running. Where should Claude try it? | Last shift tried both ideas in one folder. Could anyone tell which broke the run? |
| stale-session | A session whose files changed · fresh session with a summary | Some saved sessions are days old, and the code has moved under them. | Most of what a saved session read has been rewritten. Where does Claude carry on from? | Would you trust a session's notes on a file that's been rewritten since? |
| context-full | Findings that must outlast the session · scratchpad file | Long traces that run for hours and that someone else will pick up. | A session will run for hours yet, then change hands. What should Claude do now? | When Omar took over, what could he still find? |
| wide-search | Searches that would bury a session · subagent (Explore) | Searches across hundreds of files, for a short answer. | Where should Claude do reading this big? | How long was the answer, and how much reading did it take? |
| vague-feedback | Vague review comments · test-driven refinement | Review comments like “make it more robust”. | What goes back to Claude after a comment like that? | “Make it robust”: could Claude tell which input fails? |

**Example for unmet kinds:** the `sample` box (headline and facts exactly as in §4), above the question, captioned "For example:".

**Pre-filled from stage 1 (new; keeps stage 2 short).** Nine pages at 120–150 words each would put over 1,000 words before the first run. For each kind the learner answered right *first time* in stage 1 (from the shift record's decisions), the desk sets `picked` to that answer and swaps the page's `line` for "You chose this on night N. Keep it, or change it." It also drops the hint and the sample. Those pages fall to about 45 words and one click on Next. Only the kinds the learner missed or hasn't met get the full page with a sample. `TalkPlan` already takes `picked` per setting, so this lives in the desk. Two cautions. First, `TalkPlan` still requires every page to be seen before Run (`ready`, `plan-layouts.tsx:150`), and that is right: the learner confirms the whole runbook. Second, never pre-fill a kind the learner got right only after a hint.

**Run:** "Pin it up and run a normal night" plays `normalNight()` on `normalSlots` (two lanes) on the wall, with the desk's own timeline playback. `run.lines`: Night finished `clock(finish)`, Rework N min (bad if > 0), N orders lost (bad). `run.say`: running "Claude is working the wall on your runbook. Watch the lanes." / wrong "A normal night: {right} of {total} tasks worked the right way. Each red bar names the runbook line that sent it." / clean "Every task went the right way. The cutover is when it counts: twenty-four tasks, and a session that won't make it to morning."

**Blame mapping (`groupIssues`):** a wrong bar → `setting = bar.actions.find(!correct).task.kind`, `what = that action's text`, `because = ""`. In stage 3 only, a bar with `missingNeed` → `setting = "context-full"`, `because = "The 2:04 pickup had no notes to lean on."` The plan-layout's issue list names the setting by its plain name, so the failure reads in the learner's words ("Findings about to be lost: It kept going and compacted…").

**No board stays a board:** every setting is a single choice.

`words`: `{ run: "Pin it up and run a normal night", rerun: "Run the night again", next: "Go to migration weekend", skip: "Skip to the end", today: "Last shift's way", room: "On the wall", change: "Change the runbook" }`.

---

## 6. Stage 3 design (layout A, `TalkDay`): "Migration weekend"

**before.goals:** `nightGoals` (`night.ts:86–92`). **before.plan:** each runbook line as `{ name: <plain name>, value: <answer label> }`. **before.note:** "The reconcile session gets squeezed into a summary just after 1:20 a.m., and at 2:04 the build machine restarts and it dies mid-trace." The compaction clause is what makes the `recheck` outcome predictable: a picked-up session works from its latest summary (sessions, "What a resumed session restores"). The learner has also seen this once in stage 1 (§8, day 3).

**Guess (the prediction; not scored, but checked):** "When the reconcile session dies at 2:04, what happens?"
- `pickup` · "It picks up where it stopped" · "In minutes, with what it found"
- `recheck` · "It re-checks what it already ruled out" · "About half an hour lost"
- `restart` · "It starts the trace again from nothing" · "The lane runs late"

Checked against the crash bar (`bars.find(b => b.crash)`): every action correct and no `missingNeed` → `pickup`; correct but `missingNeed` → `recheck`; otherwise → `restart`. Text: `pickup` "It picked up where it stopped: your notes line had written down what it knew at 1:20." / `recheck` "It re-checked for half an hour: the 1:25 summary had dropped the ruled-out theory, and nothing was written down at 1:20." / `restart` "It started again: your runbook didn't pick the saved session back up." This makes the learner think about two runbook lines together, which is the mission's best idea. The crash item is `dead 0`. Its stage-1 headline ("Timezone theory ruled out") is true in stage 1, where that session never compacted. In stage 3 no box is shown, and the `recheck` text above says what the summary lost.

**running:** lines Night `clock(now)` · Orders on the shelf `left / 120` · Priya's review `x / 80 min` · Spend `$x / $6.00`. `latest` is the latest finished bar's last action text. At the crash beat (the desk's playback pauses for 2.6 s, as now), `latest` = "2:04 a.m. The build machine just restarted and took the reconcile session with it. It was summarized at 1:25."

**done.headline** (computed): if the result passed and the old night finished past 6 a.m.: "Last shift's way finished at {clock(old.finish)} with {old.ordersLost} of 120 orders lost. Yours was done by {clock(result.finish)} with every order on the shelf." With today's numbers: "Last shift's way finished at 8:08 a.m. with 120 of 120 orders lost. Yours was done by 5:00 a.m. with every order on the shelf." If it failed: "The cutover didn't hold. Each red bar names the runbook line that sent it."

**done.old:** "Last shift's way on the same night: {old.served − old.correct} tasks worked the wrong way, {rework} minutes of rework, {old.reviewMinutes} minutes of Priya's review."

**Ending copy (Omar):** held: "Done before six, every order where it should be, and nothing learned twice. Claude keeps this runbook." (trimmed 2026-12-05 for the done screen's word budget) Missed: "We didn't make it. Pick a red bar on the wall to see which runbook line sent it there."

`words`: `{ running: "Claude works the wall on your runbook.", skip: "Skip to morning", guess: "Before the night starts", guessNote: "Not scored.", again: "Run the night again", goals: "To hold the night", plan: "Your runbook", change: "Fix the runbook" }`.

---

## 7. Exam bridge

**Audit of the pack's `proofQuestions`** (`:308–429`, measured by script):

| Measure | Pack today | CCAR-F target (`exam-realism.md` §6) |
|---|---|---|
| Count | 10 (2 shown per day; `proofPerDay` unset) | 12, 3 per day |
| Stem words, median | **45** (38–49) | 40–90, median about 55 |
| Option words, mean | **15.3** | 14–25, even to ±20% |
| Correct option strictly longest | **9 of 10** | close to 0 |
| Key positions | a2 b2 c3 d3 | balanced |
| Distractors naming a real mechanism | about 30% | ≥38% |

Correctness per item: all ten keys are right. **q-fork is incomplete** (it ignores files; V4). **q-notes (b) rationale is overstated** (§2). q-direct's key says "in its own session" (V7; drop it).

**Rewrite plan.** The drafts below were measured: stems median **60** words (52–80; q-stale grew to 80 with its deciding fact, re-measured in revision 2), options mean **18.8** words, max/min within an item ≤1.12, and **the key is strictly longest in 0 of 11**. Every distractor is a real practice that fails for one reason (D-codes from `exam-realism.md` §2). **Final key letters** (reorder the options to these): direct **b**, plan **a**, split **d**, callers **c**, resume **a**, fork **c**, notes **d**, subagent **b**, feedback **c**, red **a**, stale **b**. That gives a3 b3 c3 d2. Keep a rationale for every option (≥15 words each). The text of the options is given in the order a–d as drafted. The key is marked ✓.

1. **q-direct (3.4).** Stem: "Northline's engineers use Claude Code for an order-system migration. Two tasks arrive together. One changes the label text in `src/labels.ts` from “Ref” to “Order ref”; no code reads the label and no test covers it. The other changes what the shared `normalizeRef` function returns for blank input; two callers are traced and three files that may call it have never been opened. How should the engineer start each task?"
   - Run both in plan mode, so every change in tonight's release gets the same exploration and an approved plan first. (D3)
   - ✓ Edit the label directly, and start the normalizeRef change in plan mode so its callers are mapped before any edit.
   - Make both edits directly in one session, then rely on the existing test suite to catch any caller that breaks. (tests cover only known callers)
   - Edit normalizeRef directly because it is one small function, and plan the label change because customers will see it. (D5)
2. **q-plan (3.4).** Stem: "Order references are moving from the NL- prefix to NL2-. An inventory lists fourteen services that read references, but last month the same kind of list missed a nightly reconcile job that writes to a secondary ledger. The change must ship tonight, and a reader that is missed silently drops orders. Which approach should the engineer take in Claude Code?"
   - ✓ Start in plan mode so Claude traces every reader and proposes an approach, approved before any file changes.
   - Edit all fourteen listed services directly, then run the full test suite and fix each reader that fails.
   - Edit directly, with a line in CLAUDE.md telling Claude to take extra care with any service that reads references. (D1)
   - Split the change into fourteen per-service edits and merge each one as soon as that service's own tests pass.
3. **q-split (1.6).** Stem: "A ticket reads “Migrate the order system to the new reference.” Import, nightly reconcile, billing export and order lookup all call `normalizeRef`, and every caller has now been traced. The last attempt ran as one pass that produced a 60-file diff; review stopped at file 23, and the nightly import broke two days later. How should the work be broken down?"
   - Run one pass again, but with a longer prompt that lists every file to change and the expected result for each. (D4)
   - ✓ Do the shared normalizeRef change first with tests through every caller, then each stage, then a cross-stage integration check.
   - Give each of the four stages its own session, and merge each one as soon as its own local tests pass. (no integration pass)
   - Let each stage's owner write a separate normalizer for the new reference, so that no stage has to wait on another.
4. **q-callers (1.6).** Stem: "Six expected-result rows cover `normalizeRef`: null, blank, padded, lowercase, already valid and too long. The local test runs them only through `importOrders`. `nightReconcile` calls the same function and writes to a secondary ledger. A patch passed all six rows and shipped, and that night the reconcile job dropped 15 orders. What did the test plan miss?"
   - It needed more rows through importOrders, such as references with unicode characters, tabs, and mixed separators in them. (D4)
   - nightReconcile should have been moved to a later release, so that it could get its own separate test suite.
   - The six rows should have been run against the deployed production build instead of against the patch in review. (D8)
   - ✓ The rows test a shared function, so they must run through every caller, including nightReconcile's ledger path.
5. **q-resume (1.7).** Stem: "At 2:04 a.m. the Claude Code session named `migration-54a` stopped when the build machine restarted. It had verified two call paths, ruled out a timezone theory and was partway through `reconcile/ledgerSync.ts`. `git log` shows no commits since it stopped, and nobody has edited the working tree. What should the on-call engineer run to continue the investigation?"
   - `claude --continue` run from the engineer's home directory, which reopens the most recent conversation on the machine. (wrong: `--continue` is per current directory; D11-style)
   - ✓ `claude --resume migration-54a`, which reopens the named session with its history, then ask it to finish ledgerSync.ts.
   - `claude --resume migration-54a --fork-session`, so the work goes on in a copy and the original stays clean. (D5)
   - A brand-new `claude` session handed the notes file, because a resumed session's earlier tool results can't be trusted. (the stale rule, misapplied)
6. **q-fork (1.7).** Stem: "Session `migration-54a` holds a verified analysis of `normalizeRef` at commit 54a, with all tests green. Priya wants to compare idea A (return a `{ status, ref }` object) with idea B (keep a string with ABSENT and INVALID markers). Last shift tried both inside 54a, in one checkout, and couldn't tell which edit broke the nightly run. How should she set up the comparison?"
   - Resume migration-54a for idea A, then keep going in the same session for idea B once A's tests have run.
   - Start two fresh sessions with no history, one for each idea, each re-analyzing normalizeRef from the very beginning.
   - ✓ Fork migration-54a once per idea with `--fork-session`, each from its own git worktree at commit 54a. (17 words; a is 20, b 17, d 19)
   - Fork idea B from idea A's session after A finishes, so that B can build on what A's attempt learned.
   - Explanation: "Resuming appends to a session; forking (`--fork-session`, `fork_session` / `forkSession` in the Agent SDK) copies its history into a new one. Forks branch the conversation, not the files, so two ideas that edit code each need their own checkout. A worktree made with `claude -w` starts from the remote default branch unless `worktree.baseRef` is `"head"`, so make it at 54a (for example `git worktree add ../idea-b 54a`)." Sources: agent-sdk/sessions; worktrees ("Choose the base branch", "Resume a worktree session").
7. **q-notes (5.4).** Stem: "Three hours into tracing `normalizeRef`, the session holds two verified call paths, one rejected timezone theory and three files not yet inspected. Auto-compaction is close. At 6 a.m. Omar takes over in a new session and will read only `notes/migration-handoff.md`, which currently says “Nearly there.” What best preserves the investigation for him?"
   - ✓ Rewrite the notes file with the verified paths, rejected theory and three unchecked files, each under a heading.
   - Run `/compact` now with focus instructions to keep the call paths and unchecked files, so the summary carries them. (Omar's new session never sees the summary)
   - Export the whole transcript with `/export` into the notes file, so nothing the session saw is left out.
   - Name the session with `/rename normalizeref-trace` so Omar can resume it by name and read the history himself. (stem: he reads only the notes, and the history will be compacted)
8. **q-subagent (5.4).** Stem: "Omar needs every file that reads the order reference across a 420-file, six-package repository. His main Claude Code session already holds tonight's cutover plan and several hours of decisions. A plain grep returns 900 matching lines, most of them comments and tests. What should he do to get an accurate list without crowding out the plan?"
   - Have the main session open and read all 420 files itself, so every finding sits next to the cutover plan.
   - ✓ Ask Claude to use the Explore subagent with the exact scope, returning the files found and anything it couldn't check.
   - Fork the main session with `--fork-session`, run the full search inside the fork, then copy the list back. (a fork starts just as full)
   - Run `/clear` to empty the context, run the search in the same terminal, then paste the plan back in. (loses the decisions)
   - Explanation: "A regular subagent starts with a fresh, isolated context and sees only the delegation message Claude writes, so the exact scope must be in it. Explore is read-only (Write and Edit are denied) and returns a summary, so the 420 reads never enter the main session. A copy made with `--fork-session` is a session, not a subagent, and starts with the whole long history." Source: https://code.claude.com/docs/en/sub-agents. Rationale for (a): "The reads bury the cutover plan under 420 files" (not "summarized away"; see §2).
9. **q-feedback (3.5).** Stem: "A reviewer comments on Claude's `normalizeRef` diff: “This feels fragile. Make it more robust.” Two bugs are open: a `null` reference crashed the nightly import, and `""` was written to the ledger as if it were real. The contract says null means absent, blank means invalid, and any other string is trimmed and upper-cased. What should go back to Claude?"
   - The reviewer's comment as written, plus a new line in CLAUDE.md telling Claude to prefer defensive, robust code. (D1)
   - ✓ Failing tests from the contract (null → absent, `""` → invalid, `" nl-0042 "` → NL-0042), iterated until they pass.
   - A request for a full rewrite plan in plan mode, so the reviewer can approve every change before any edit. (D3)
   - A request to wrap every caller of normalizeRef in try/catch error handling, so that no caller can crash again. (D8)
10. **q-red (3.5).** Stem: "A test table for `normalizeRef` has three rows: one expects `null` to throw, because that is what the code does today; one expects `""` to come back as `""`; one checks a normal reference. The deployed code passes all three rows, yet two bug reports about null and blank references are still open. What is wrong with the table?"
    - It needs more rows with valid references in different formats, so the normal path is covered more thoroughly.
    - It should run only against the new patch, since the deployed code is already known to behave wrongly.
    - ✓ Its expectations copy today's behaviour; taken from the contract instead, the table fails now and gives Claude a target.
    - Its expected values should be left empty, so that Claude can infer the right behaviour for each input itself.
11. **q-stale (1.7, new; `concept: "stale-session"`).** Stem: "On Friday the session `billing-refs` checked nine of twelve billing export files and recorded a finding for each. Over the weekend a refactor merged 40 commits into `billing/`, rewriting seven of the nine files it had checked and moving four of them to new paths, so several files the session read no longer exist where it read them. On Monday the engineer wants the last three files checked and only findings that still hold carried forward. What should she do?"
    - Resume `billing-refs` and tell it which files changed, so it rechecks those before finishing the last three. (right for one or two changed files, as the guide names it; here seven of nine changed and four moved, so most of what it would carry back is out of date: D5)
    - Resume it with `--fork-session`, so the original analysis stays intact while the copy finishes the remaining files.
    - ✓ Start a new session from a written summary of what still holds, flagging the seven rewritten files to recheck.
    - Resume it and run `/compact` first, so a fresh summary replaces the old file reads before it carries on. (a summary of stale reads is still stale)
12. **Optional 12th (1.6, fixed chain against adaptive):** "Add tests to the legacy billing code" with no map of the modules; the key maps the structure and ranks by risk, then plans and adapts. Distractors: a fixed per-folder chain written up front, one pass, and per-file passes with no plan. Write it to the same shape as the items above.

**`proofPerDay: 3`** (as the cutting table). With 12 items over about four counted nights, every item is seen.

---

## 8. Implementation notes

### Files to touch

**`lib/missions/packs/migration-review.ts`**
- `Concept` adds `"stale-session"`. `Route` drops `"offload"` and adds `"notes" | "subagent" | "fresh" | "fork-shared"`. `routes`: labels as in §4 (the old panel shows them too; `fork-shared` "A copy, same files").
- **Answer sets per kind (new, one table):** `answerSet: Record<Concept, readonly Route[]>` exported from the pack, so the desk, stage 2 and `check-night` read one source. `one-liner`, `sweeping`: `[direct, plan, split]`. `too-broad`: `[direct, plan, split]` with its own labels (a per-kind `labelOf(kind, route)` / `detailOf(kind, route)`). `dead-session`, `stale-session`: `[resume, fork, fresh]`. `alternative`: `[resume, fork-shared, fork]`. `context-full`: `[direct, resume, notes]`. `wide-search`: `[direct, fork, subagent]`. `vague-feedback`: `[direct, plan, refine]`.
- Variants: add `say` to every variant (§4) and the `known` rewrites. Add `stale-session` variants (2) and `dead-session` variant 3 (optional). Fix the alternative-2 `known`. `firstPiece` keeps kind `sweeping` and gets the `say` from §4.
- `correctRoute`: context-full → `notes`, wide-search → `subagent`, stale-session → `fresh` (alternative stays `fork`, too-broad stays `split`). `replacedRoute`: alternative and stale-session → `resume`, the rest → `direct`.
- `wrong`: entries for every wrong route in each kind's `answerSet`, and nothing else (stage 2 offers the same sets). New entries: `alternative["fork-shared"]`, `context-full.resume`, `wide-search.fork`, `stale-session.resume` and `.fork`, `dead-session.fresh`. **But `scripts/check-night.cjs:43–47` loops over every route for every kind**, so either fill all combinations or change that loop to the family's routes (preferred; see below). Reword the texts per §4.
- `conceptNotes` per §2 and §4, plus a new `stale-session` note.
- `proofQuestions` per §7. Set `content.proofPerDay = 3`.
- `content.concepts` and `unlockOrder`: `[["one-liner","sweeping","too-broad"],["dead-session","alternative","stale-session"],["context-full","wide-search","vague-feedback"]]`.
- `rules.kinds`: add `stale-session` (label "A session whose files have changed", detail "saved history, code rewritten since", sample `taskFor("stale-session", 0)`).
- `normal()`: add `customer("Hugo Lind", taskFor("stale-session", 1))` (9 tasks). Note that `stale 1` is rewritten (§4).
- **Show the notes → pickup dependency once in stage 1 (new).** In `tickets()`, on the night `context-full` unlocks (night 3), when `picks` include `context-full`: put it at index 1 and make index 3 a returning `dead-session` (variant 0). Replace a returning pick, so the count holds, and keep the concept record honest (`returning: true`). Indices 1 and 3 share a lane under `nightSoFar`'s `t % 2` rule. `nightSoFar` gives a `dead-session` slot `needs` = the latest earlier `context-full` slot in the same lane. When the learner's pickup is right but the notes weren't, the result screen says so in the learner's words: "Right call: it picked the session back up. But the findings weren't written down at {clock}, so it spent half an hour re-checking what it had ruled out." The bar shows the extra 30 minutes in red. Stage 3's prediction then rests on something already seen. `big()`: replace index 21 (`["dead-session", 2, "Jalen Brooks"]`) with `["stale-session", 0, "Jalen Brooks"]`. Index 11 must stay `dead-session` (check-night asserts it).
- `day.routeMinutes`: `{ plan: 5, split: 4, refine: 4, notes: 2, subagent: 2, fork: 2, "fork-shared": 2, fresh: 2 }`. `day.routeCents`: `{ plan: 8, subagent: 10, notes: 4, fork: 6, "fork-shared": 6, split: 4, refine: 6, resume: 2, fresh: 4 }`. `handoffRoutes: ["notes", "subagent"]`.
- `guide.hand` and `copy.unlock` per §4. `people.why`: Omar for 1.7/5.4 (unchanged).

**`lib/missions/night.ts`**
- `approachMinutes`: replace `offload: 10` with `notes: 10, subagent: 10`, add `fresh: 10` and `"fork-shared": 10`, and raise `fork` to 12 (a new worktree is a fresh checkout to set up). Re-run `check-night`: three `alternative` tasks in `big()` add 6 minutes in all.
- `normalSlots`: length `normalNight().length` (9).
- `missingNeed` text per §2.
- Export a helper for stage 1: `nightSoFar(done, current)`, which builds `customers`, `slots` (`{ index: t, lane: t % 2 ? "billing" : "import", at: 10 + t * 26 }`, as in `night-desk.tsx:244`) and the pick map from `HandDone[]` and returns `{ result, now }`. `now` is the end of the latest bar while a result is on screen, `max(slot.at, laneEnds[lane])` while a task waits, else `finish`. Follow-up items keep their id (`task.next` is created once in `taskFor`), so the pick map by `item.id` works with `playNight`'s follow loop.

**`components/night-desk.tsx`**
- Take `MissionDeskProps` (add `currentGuide`). Add the `talkLayout()` branch with `data-dock="talk"` on the section. Keep the existing `Tonight`/`Runbook`/`Cutover` under `?work=panel`.
- Stage 1: a `HandStory<Task>` built from §4: `sayOf`, `evidenceOf`, `questionOf` (per kind, §4), `answersOf` (from `answerSet` with per-kind labels, `arranged` by id, `priced`), `hints`, `rules`, `missNote` (default concept note), `readings`, and `scene` built with `sceneAt(nightSoFar(...))` (`sceneAt` exists at `:54`).
- Stage 2: `TalkPlan` with §5's settings. Run with the desk's existing time-based `usePlayback` (`:71`). Derive `run.shown` from bars with `end <= now`. Build `issues` with `groupIssues`, adapting bars to `DayStep`-like `{ correct, actions }` (a small local adapter: `{ correct: bar.correct && !bar.missingNeed, actions: bar.actions.map(a => ({ item: a.task, route: a.route, correct: a.correct, text: a.text })) }`).
- Stage 3: `TalkDay` with §6, keeping the crash pause.
- Saved-rules migration on read: if `rules["context-full"] === "offload"`, set `"notes"`; if `rules["wide-search"] === "offload"`, set `"subagent"`. Do this before `rulesComplete`, so a learner who already wrote a runbook isn't sent back. A missing `stale-session` line *should* reopen the runbook. Say so on its page with `line`, and in `StageGuideCard`: "One new line tonight: sessions whose files changed."

**`lib/scene/night-room.ts`** and wiring
- Register as `missionRooms.night` (`lib/scene/mission-rooms.ts`), with the signature `(kit, scene, room, residents)` and `set(state)` reading `state?.night`. Remove the direct wiring in `mission-interior.ts` (lines 17, 388–389, the `!night` in 405, the `night ?` branch at 481, and `night?.update` at 491). Then `focus`, `zoom` and `drivesResidents` come for free.
- `focus()`: the wall screen centre (`[1.17, 1.93, -4.27]`) by default. The RECONCILE rack (`[6.7, 1.4, -4.35]`) while `night.crash`. The notes board for 2 s after a `notes` move. `zoom: 1.3` (the screen is wide).
- Tween the displayed `now` toward `night.now` in `update()` (for example 90 night-minutes per second), so the needle runs between slots in stage 1 the way `Tonight` animates it today. Redraw the canvas when the rounded displayed minute changes.
- `NightScene` (`room-reactions.ts:121`) gains optional fields: `due?: { lane: number; at: number }` (a dashed outline where the waiting task will start); `last?: { route: string; lane: number; correct: boolean }` (drives the residents' beat and the notes and subagent props); `notes?: "empty" | "nearly" | "filled"`; `highlight?: string` (stage 2 `onView`; optional).
- Residents per §3. Copy the walk-to-target pattern from `lib/scene/catalog-room.ts` (residents 0 and 1, `walk`, `act`, `work`).

**Other files**
- `lib/claude/orientations/batch-b.ts:6, :12`: new text; delete `"[object Object]"`.
- `lib/glossary/claude.ts:83`: fork wording (§2), and add `/branch` to its forms.
- Glossary, checked 2026-11-29 (all files merge into one glossary, `lib/glossary/index.ts:11`). These already exist: `session-claude-code` (`work/batch-b.ts:5`), `commit` (`:9`), `caller` (`:22`), `commit-54a` (`:66`), `normalizeRef` (`:68`), `worktree` (`work/batch-f.ts:225`), `plan-mode`, `compaction`, `scratchpad`, `subagent` (`claude.ts:80–86`). **Add:** `explore-subagent` (term "Explore subagent", forms `["Explore subagent", "Explore agent"]`, plain "Claude Code's built-in read-only helper for searching code. It can't edit files, reads in its own empty context, and sends back only what it found."). **Extend:** `session-claude-code` gets the forms "saved session", "reconcile session", "billing session", "lookup session", "prep session", and its `plain` takes the docs' wording: "A saved conversation with Claude Code, tied to a project folder: its messages, file reads and edits. It can be picked up again later (resumed), copied (forked) or replaced by a fresh one." `worktree`'s `plain` becomes "…gives each session or agent its own separate copy of the files…" (today it says only "each agent"). Run `scripts/check-orientation.cjs`.
- `scripts/check-night.cjs`: replace the all-routes loop (`:43–47`) with each kind's `answerSet` routes, and assert that every set has exactly one correct route. Keep the other assertions. Re-check the window assertion (`:34`: sound rules finish between 4:00 and 6:00). By hand: the route changes move spend from $5.10 to about $4.94, add about 10 minutes to one reconcile-lane bar (fresh 10 against resume 5) and 6 minutes across the three `alternative` tasks (fork 12), so it should still pass. Run it.
- `research/mission-map.md` rollout table: add the row once it's done.

### Shared kit

Nothing new is needed. `TalkHand` (answers with details, hints, rightRule, readings, scene, watch, follow-ups), `TalkPlan` (options, sample, today, issues, onView, words), `TalkDay` (guesses, running.latest, done.headline/old/guess/goals/issues) and `groupIssues` already cover it. Two desk-local notes:
- `HandStory.scene` doesn't receive the plan. The desk rebuilds customers and slots from `done` plus `current` (above), which is enough, because a ticket's first `HandDone` entry is its first item.
- `TalkDay`'s crash beat is a `latest` line plus the desk playback's pause. No new prop.

### Risks
1. **Saved runbooks.** Removing `offload` makes `rulesComplete` false for anyone with a saved runbook, unless the read-time migration above runs. Adding `stale-session` reopens the runbook by design.
2. **Stored shift records** with route `"offload"` in `picks` only matter in the session they were made in; `ShiftState` keeps concepts and decisions, not routes. Check `lib/shifts/storage.ts` before relying on this.
3. **Answer position leaks.** Use the stable shuffle. Never put the key in the same slot for every item of a kind.
4. **check-night window.** New costs could push sound rules past 6:00 or out of the "within 120 minutes" window. Re-run after the pack changes.
5. **Camera framing.** The wall screen (6.5 m wide) and the racks (x 5.5–7.9) are far apart. Check at 1440×900 that `focus` with the box over the room leaves the screen's lanes readable and the racks in view at 2:04.
6. **Fork + worktree wording.** Verified (worktrees, "Resume a worktree session": a fork "starts in the directory you launched Claude from" and leaves the original's worktree untouched). Still teach the principle, not a recipe, and never say `claude -w` makes a worktree "at the same point": by default it branches from the remote default branch (`worktree.baseRef: "fresh"`).
8. **Two meanings of "fork".** The docs also have a "fork" *subagent* that inherits the conversation (sub-agents). This mission says "a copy of the session" on screen and keeps "fork" for `--fork-session` / `/branch` in the rules. It never calls a subagent a fork.
9. **`context-full` distractors are real practices.** A focused `/compact` and resuming by name are both documented and often right. They lose here only because of the two facts on every variant: hours more work, then a new person. If a variant is edited and loses either fact, the key becomes contestable.
10. **Day-3 dependency pair** changes the night-3 ticket mix. Check that the shift engine's spaced-review record accepts a forced returning `dead-session`.
7. **The old academy lab** (`lib/labs/claude/release-review.ts`, `components/academy/mission-lab.tsx:292`) shares the mission id. It's untouched here, but check that its copy doesn't contradict the fork correction.

### Word-count targets (count everything on screen, including chrome)
| Screen | Target | Estimate with §4 copy |
|---|---|---|
| Stage 1 intro (TalkIntro) | ≤ 120 | orientation 63 + opener 35 + button = about 100 |
| Stage 1 work (every kind) | **≤ 110**, no scroll at 1440×900 | **Measured by script on the heaviest variant of each set** (say + kind + headline + fact labels and values + question + 3 labels + 3 details with minutes), plus about 22 words of chrome (readings line, kind label, collapsed “Your job”, hint button, skill tag): too-broad 0 = 85 + 22 = **107**; alternative 0 = 87 + 22 = **109**; stale 0 = 82 + 22 = **104**; context-full 1 = 87 + 22 = **109**; wide-search 0 = 85 + 22 = **107**. Revision 1's estimate of 95–105 left out the chrome. Rule for edits: a say line ≤ 13 words, a detail ≤ 5 words before the minutes, a fact ≤ 12 words. Anything longer goes to More details. |
| Stage 1 result | ≤ 90 | choice 6 + result 18–24 + rule 18 + skill tag 8 + Continue |
| End of night | ≤ 130 (plus exam items) | |
| Stage 2 setting page | ≤ 120 (≤ 150 with a sample box) | Full page: line 12 + question 12 + 3 options × 9 + hint 12 + chrome 15 = about 78. A pre-filled page (§5): line 10 + question 12 + options 27 = about 50. |
| Stage 2 run result | ≤ 110 | |
| Stage 3 before | ≤ 120 | goals 30 + runbook 9 short lines + guess 25 |
| Stage 3 running | ≤ 50 | |
| Stage 3 done | ≤ 130 | headline 28 + goals 30 + old 22 + guess 15 + ending 25 |
| Exam item | stem 52–80, options 17–21 | measured (§7) |

---

## 9. Response to the critique (revision 2)

### Blocking: all five fixed
1. **`too-broad` keyed against 3.4.** Fixed. It has its own answers, and the key is "Plan it in stages", so plan mode and decomposition are honoured together. The wrong `plan` answer is "Plan it as one change", and its result says exactly that (§4 A2, §1 V2, §2).
2. **Facts that echo the key's words.** Fixed. `alternative` facts say what is editing which file. `context-full` facts say how long it runs and who takes over, and the notes file moved under More details. `wide-search` facts give a size ("About 30 files that really use it"), never "a list". `stale 0` lost "still hold". The kind label is "Session ·", not "Saved session ·". Every row was re-checked against its own answers. Three second hints that named the answer were rewritten (`too-broad`, `alternative`, `wide-search`), and the `context-full` key's detail no longer repeats "checked / ruled out".
3. **Jargon.** Fixed on the work screens: "places that use it", "the shared reference cleaner (normalizeRef)", "a copy of the session", "own files", "a helper Claude… starts empty", and "Compact" with a plain detail. The orientation defines a session in the docs' words. "Commit 54a" moved to More details. The glossary part is partly rejected (below).
4. **`stale 1` ambiguous.** Fixed. A refactor rewrote 11 of the 14 files it read and moved the cache.
5. **`alternative` taught the misconception.** Fixed. The answers are "Carry on in the saved session" / "A copy of the session, same files" (new route `fork-shared`, last shift's failure) / "A copy of the session, own files" (key). In `alternative 0`, idea A is already running in its own copy.

### Fact disputes: all five accepted after checking the source
- Fork + worktree is **verified** (worktrees, "Resume a worktree session"; sessions, resume by name across worktrees). §2 and Risk 6 are upgraded.
- `claude -w` branches from the remote default branch by default (`worktree.baseRef: "fresh"`; worktrees, "Choose the base branch"). Copy now says "its own git worktree at commit 54a", with `git worktree add ../idea-b 54a` as the only command shown (§2, q-fork explanation).
- The verified-correct list is unchanged.
- Compaction re-injects the plan-mode plan and re-reads up to five recent files (context-window). Pack `:270`, `:273` and `:397` "summarized away" become "buried", and the q-notes wording avoids "open files" (§2).
- "Trusts its old reads" is marked guide-level and unverified against the docs, and reworded as what happens. The agent-sdk "often more robust" line is no longer cited (§2).

### Improvements adopted
Per-kind answers for `context-full` (focused `/compact` and resume-by-name as the real distractors) and `wide-search` (a session copy as the distractor). A rule that says "a regular subagent starts empty", kept apart from the docs' fork subagent. The stage-3 note on the 1:25 compaction, and the `recheck` text. The notes → pickup dependency shown once on night 3 of stage 1 (§8). The two-terminals fact and `/branch` in the `alternative` note. Stage 2 pre-filled from first-time-right stage-1 answers (§5). Word budget measured by script with chrome, and copy trimmed to ≤110 (§8 table). q-stale's deciding fact (moved paths). One distinct room beat per move (§3). Per-kind questions (`alternative`: "Where should the new idea run?").

### Rejected critique
- **"The glossary has no entry for session, worktree, caller, commit or Explore."** Partly rejected. All of the glossary files merge into one (`lib/glossary/index.ts:11`). `session-claude-code`, `commit`, `caller` and `commit-54a` exist in `lib/glossary/work/batch-b.ts:5–66`, and `worktree` exists in `work/batch-f.ts:225`. Only **Explore** is missing, so it is added. The session entry gets more forms and the docs' wording, and the worktree entry is broadened (§8). Adding duplicate entries would make two definitions compete for the same words.
- **Critic's exact `too-broad` labels** ("One 60-file change, now" / "Plan all 60 files as one change" / "Plan it in stages: the shared piece first, then a check they fit"). The intent is adopted, the wording isn't. The critic's key was the longest label (rule 2: the right answer is never the longest), and "60" in two labels pointed at the odd one out. The labels used are "Make the change now" / "Plan it as one change" / "Plan it in stages", with the specifics in the details.


---

## 10. Conversion record (2026-11-29, mission session)

Built on layout A in all three stages (`?work=panel` keeps the old bottom panel). Not checked in the browser.

**Where the build departs from this brief, and why**
1. **Seven route ids, beats per kind.** The kit allows seven routes, so no new ids were added. `answerSet` maps each kind's route id to what the move is (`Answer.beat`): `fresh` is the sessions' `direct`, `fork-shared` is the second idea's `split`, notes and the helper Claude are `offload` on the kind they're right for. Saved runbooks with `offload` stay right, so no read-time migration was needed.
2. **The two 5.4 kinds share one answer set** ("Compact now, naming what to keep" / "Write the findings to a file" / "Give it to a helper Claude"), one question ("What should Claude do now?") and neutral fact labels ("In the chat", "Next"). With their own sets (§4 C1, C2) the set alone named the key. The name-the-session and search-in-a-copy distractors live on in q-notes (c) and q-subagent (c).
3. **The sessions' copy answer is "A copy of the session, own files"**, the second idea's key, so "own files" marks the right answer on 3 of 9 session tasks, not all. A copy costs 10 minutes everywhere (not 12): the extra two minutes made "the dearest answer" a sure cue on the second idea and isn't a documented cost.
4. **Per-variant wording** (`Task.answers`): keys are worded differently across variants, and say lines sometimes announce the right move (one-liners, cf 1, ws 2, sweeping 2, dead 0/3) and sometimes a wrong one (sweeping 0, too-broad 1, dead 2, stale 0, cf 2, vf 1).
5. **Stage 2 is not pre-filled** (§5): the shift record keeps neither the route picked nor whether a hint was opened, so "never pre-fill a kind right only after a hint" can't be honoured. Every page is a full page.
6. **Orientation is 40 words** (`check-orientation` allows 15–40) and defines a session inline. "worktree" and "subagent" stay out of its term list: the check reads the mission's text, not the pack, and they don't occur there.
7. The review comment's box label is "Review comment"; the file moved to More details (word budget).

**Checked by script** (scratch, not in the repo): a surface-cue guesser over all 28 variants × 6 orders. Every family of look-alike tasks (changes, sessions, findings, feedback) stays at or under 50% for position, label or detail length, cost, the announced move, question or evidence word overlap, and "the answer with file/copy/plan in it". Within a single kind, cost still predicts the key (a one-liner's key is the cheapest, a sweeping change's the dearest): that is the lesson, and the kinds look alike. Heaviest stage-1 box: 94 words before chrome (alternative 2), most 80–92. Exam items: 12, keys a3 b3 c3 d3, stems 58–80 words, options within 1.3× of each other, key never strictly longest, no 12-word overlap with the practice banks.

## 11. Browser play-through (2026-12-05)

Played at 1440×900 and on a phone: stage 1 (two days, wrong answers, both hints, every result screen, the exam items), every runbook page, a failing and a clean normal night, and the cutover with the crash. No console errors. Fixed:
1. **The import rack was invisible.** The office's own equipment bank (room-scenes.ts, x 5.2–6.25, z −3.94…−3.17) stood in front of it, and the import lane is half of every by-hand night. The racks moved right and narrowed (x 6.35 / 7.15 / 7.95, 0.74 wide, lights on their right half); the clock and alarm follow the middle rack.
2. **Rack beats happened under the box, and Omar never arrived.** The camera only glanced 45% toward a rack for 7 s, and his walk from the desk takes about 9 s, so he turned back halfway. `NightScene.reviewing` now holds the camera on the move's place (rack and Omar, the notes board, the helper strip, the order shelf when orders were lost, the wall for other misses) and keeps Omar at the rack until the next task. The COPY light, OWN FILES crate and helper strip stay lit while the result is read; a resumed rack runs again.
3. **The rack named didn't match the story.** By hand, lanes alternate by entry, so "the reconcile session died" sent you to the billing rack. Session moves now go to the session's own rack (`sessionRack` in the desk).
4. **The clock ran backwards** between tasks ("Night 9:57" then "Night 9:28": two lanes). The readings now say "Done at" on a result and "This task starts" on a waiting task.
5. **Rework in two units.** The wall said "Rework 98 min" and Priya said "We still owe 14 minutes" (the pack's minutes, ×7 on the wall). `closingSome` carries no number; `callbacks` multiplies by 7 (check-night asserts it).
6. **Result screens were long** (115–174 words): miss notes repeated the facts already on screen. They now say why in about 20 words; rules are shorter, and the day's recap no longer scrolls or shows raw backticks.
7. **Runbook pages** (148–179 words, "On the wall: the wall"): short page names ("Small changes", "Stopped sessions"…), "Where it shows: the wall", at most three blamed lines per run with a count. Now 121–135 words, and 121 on a failing run (was 307, scrolling).
8. **Stage 3:** the 1:20/2:04 note now shows on every run (a held runbook used to replace it, leaving the guess unanswerable); a failed cutover no longer gets the "every order on the shelf" headline; old-way rework in hours. Before 139 words (was 146), done 136 (was 143).
9. The office's "SERVICE REVIEW" sign above the wall is covered by "THE MIGRATION WALL"; `context-full 0`'s say line now says what Claude is about to do (check-night asserts "about to" on every say line).

Still over budget: stage-1 work screens 105–129 words (alternative variants heaviest), result screens 115–156 (the kit keeps the speaker and box on the result). On a phone, runbook pages 3–9 scroll about 60 px inside the sheet (the kit's footer buttons).

## Shared edits

For the batch integrator (files outside this mission's own):
- `lib/glossary/work/batch-b.ts`, `session-claude-code`: add the forms "saved session", "reconcile session", "billing session", "lookup session", "prep session"; plain: "A saved conversation with Claude Code, tied to a project folder: its messages, file reads and edits. It can be picked up again later (resumed), copied (forked) or replaced by a fresh one." Today "session" alone isn't caught by the glossary on the work screen ("Session · migration-54a").
- `lib/glossary/work/batch-f.ts`, `worktree`: plain "…gives each session or agent its own separate copy of the files…" (it says only "each agent").
- `research/mission-map.md` rollout table: add "migration-review (night) | done | done | done | done | not yet".
- `lib/claude/mission-experiences.ts`, `release-review.arrival` still describes the old workbench ("the test runner's notes"). Rewriting it removes text that `check-orientation` finds terms in ("saved baseline", "normalizeRef contract"), so re-run that check with the new arrival and trim the term list to match.

Applied in this session as targeted edits (allowed files): `lib/claude/orientations/batch-b.ts` (`release-review` text; `"[object Object]"` removed), `lib/glossary/claude.ts` (`resume`: a fork copies the conversation, not the files, plus the `/branch` form; new `explore-subagent`), and `lib/glossary/claude-lessons.ts` regenerated with `node scripts/build-glossary-lessons.cjs`.
- `components/missions/talk-hand.tsx` recap: "Orders lost: 1" counts consequences with a stake (`record.counts.stake`), while this mission's wall and readings count orders (15 per loss). A pack-level unit (for example `copy.stakeEach: 15`) would let the recap say "Orders lost: 15". `stakeLabel` can't change here: city-impact uses it with the big day's real order count.
- `components/missions/plan-layouts.tsx` Issues: "Change {name}" reads oddly with plural page names ("Change huge changes"); a `words.changeLine` template ("Fix the {name} line") would help every desk.

### Revision 3 (2026-12-06, after two cold critiques)
- Counter-variants: too-broad 3 (one repeated pattern: agree it once, then apply) and 4 (unknown structure: map first, adaptive), alternative 3 (two designs on paper: a plain fork, same folder), vague-feedback 3 and 4 (the comment already names the input, or carries the failing test). `Task.key` overrides the kind's key; `ruleKind` files them under the runbook line whose answer is the key (they only come by hand; check-night asserts both). Proposals are now right on too-broad 2/4 and vague 1/3.
- Too-broad rests on attention dilution (one pass misses breaks mid-way, contradicts itself), not review capacity; each split-keyed variant has its own first stage (kind one-liner, keyed direct: plan, then execute). The `trace` paper is gone from too-broad and the sweeping 1/2 papers match their facts.
- By hand, a task with a session runs in that session's lane (`laneFor` in night.ts), so the bar, rack, watch line and reading name one lane; readings say "Reconcile lane · starts/done at …" and the wall clock shows that lane and time.
- Session `migration-54a` is now `reconcile-trace` (the work glossary's 54a entry described a commit). Subagent and Explore wording follows the docs (no history, hand-off is the task; no edit tools).
- Runbook pages drop the "Last shift's way" tag. Stage-1 key is the longest label on 15 of 36 tasks (check-night checks 20–45%); exam keys strictly longest on 3 of 13; new q-compare (plain fork, paper comparison).

## Shared edits (revision 3)
- `components/missions/work-layouts.tsx` Question: show "Exam skill X · name" only on the first item or two of day 1, or after the answer (it already appears in the result row). It names the skill above the options on every item.
- `components/missions/talk-hand.tsx`: make the watch line a button that replays the room's beat; per-room camera zoom while a result is read (racks are small at zoom 1.3).
- `components/glossary/peek.tsx`: open on click or after a hover delay, placed so it never covers the answer row.
- `lib/glossary/work/batch-b.ts` `commit-54a`: drop the form "migration-54a" and the session sentence (this mission no longer uses that session name).
- TalkDone copy on practice days: "Would count toward its skill on a real day"; "1 with a hint" → say whether the hinted one was missed.
